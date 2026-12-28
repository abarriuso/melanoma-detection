// Carga de modelos e inferencia. Se ejecuta dentro del worker
// (inference.worker.js); la interfaz habla con él a través de inference.js.
import * as tf from '@tensorflow/tfjs';
import { getModel } from './constants';

const BASE = import.meta.env.BASE_URL;
const modelCache = new Map();
const metaCache = new Map();
// Último oyente de progreso por modelo: si se vuelve a un modelo que aún se
// está descargando, la descarga en curso informa a quien preguntó el último.
const progressListeners = new Map();
let activeModelId = 'efficientnetv2s';
// Último modelo pedido: si el usuario cambia mientras otro descarga, el que
// termina tarde no debe expulsar de la caché al que está en uso.
let lastRequestedId = null;

/**
 * Libera los pesos de un modelo cacheado y lo saca de la caché.
 * @param {string} id
 */
export function disposeModel(id) {
  // Mientras carga, la caché guarda la Promise: basta con sacarla, porque al
  // terminar loadModel ve que ya no está y libera el modelo él mismo.
  const entry = modelCache.get(id);
  if (entry && !(entry instanceof Promise)) entry.dispose?.();
  modelCache.delete(id);
  metaCache.delete(id);
}

let backendPromise = null;
async function ensureBackend() {
  if (backendPromise) return backendPromise;
  backendPromise = (async () => {
    // WebAssembly y no WebGL: da el mismo resultado sin compilar shaders (en
    // un móvil modesto congelaba la página varios segundos), sin depender de
    // la memoria de la GPU y también en segundo plano en Safari, donde TF.js
    // no admite WebGL dentro de un worker.
    try {
      if (await tf.setBackend('wasm') === false) throw new Error('wasm no disponible');
      await tf.ready();
      return;
    } catch {
      // Sin WebAssembly (p. ej. iPhone en modo de aislamiento): JavaScript puro.
    }
    await tf.setBackend('cpu');
    await tf.ready();
  })();
  // Un arranque fallido no se recuerda: "Reintentar" debe poder repetirlo.
  backendPromise.catch(() => { backendPromise = null; });
  return backendPromise;
}

export function calibrate(p, temperature) {
  if (temperature == null || temperature === 1.0) return p;
  const eps = 1e-7;
  const clamped = Math.min(Math.max(p, eps), 1 - eps);
  const logit = Math.log(clamped / (1 - clamped));
  return 1 / (1 + Math.exp(-logit / temperature));
}

/**
 * Carga un modelo específico por ID. Usa caché por modelo.
 * @param {string} modelId
 * @param {(fraction: number) => void} [onProgress]
 * @returns {Promise<tf.LayersModel>}
 */
export async function loadModel(modelId, onProgress) {
  const id = modelId || activeModelId;
  const entry = getModel(id);
  if (!entry) return Promise.reject(new Error(`Modelo "${id}" no encontrado en el registro`));
  lastRequestedId = id;
  if (onProgress) progressListeners.set(id, onProgress);

  const cached = modelCache.get(id);
  if (cached) {
    /* Si ya está cargando (Promise pendiente), reusarla */
    if (cached instanceof Promise) return cached;
    const meta = metaCache.get(id);
    if (meta?.version !== entry.version) {
      console.warn(`Version mismatch for ${id}, reloading...`);
      // Disponer el modelo viejo: borrar solo la entrada fugaba sus pesos.
      disposeModel(id);
    } else {
      return cached;
    }
  }

  // La versión en la URL (TF.js la propaga a los shards) evita que un móvil
  // con el modelo anterior en caché mezcle pesos viejos y nuevos.
  const url = `${BASE}${entry.path}?v=${entry.version}`;
  const load = async () => {
    await ensureBackend();
    const model = await tf.loadLayersModel(url, {
      onProgress: (fraction) => progressListeners.get(id)?.(fraction),
    });
    // Primera pasada en vacío, mientras el modelo aún se muestra como
    // «cargando»: reserva memoria y deja los pesos preparados, para que el
    // primer análisis de verdad no pague ese coste.
    try {
      const warm = tf.tidy(() => model.predict(tf.zeros([1, 224, 224, 3])));
      await warm.data();
      warm.dispose();
    } catch {
      // Si el warmup falla, la inferencia real lo intentará de nuevo
      // (y su propio error se gestiona en predictImage/useImageAnalysis).
    }
    if (modelCache.get(id) !== promise) {
      // La entrada fue reemplazada o expulsada mientras cargaba: este
      // modelo ya no es el activo, disponerlo para no fugar sus pesos.
      model.dispose?.();
      return model;
    }
    if (lastRequestedId !== id) {
      // Mientras descargaba se pidió otro modelo: se libera este y se deja
      // en paz al que está en uso.
      modelCache.delete(id);
      model.dispose?.();
      return model;
    }
    if (model.userDefinedMetadata) {
      metaCache.set(id, model.userDefinedMetadata);
    } else {
      metaCache.set(id, { version: entry.version, temperature: entry.temperature });
    }
    // Guardar el modelo resuelto (no la Promise) para poder disponerlo.
    modelCache.set(id, model);
    // Política de caché: conservar solo el modelo activo. Los tres modelos
    // juntos suman ~60 MB de pesos residentes en memoria, así que al terminar
    // de cargar uno se dispone cualquier otro que hubiera en caché.
    for (const otherId of [...modelCache.keys()]) {
      if (otherId !== id) disposeModel(otherId);
    }
    return model;
  };
  const promise = load();
  modelCache.set(id, promise);
  // Una carga fallida (red caída, shard que no llega) sale de la caché: si la
  // promesa rechazada se quedara, reintentar devolvería siempre el mismo error.
  promise.catch(() => {
    if (modelCache.get(id) === promise) disposeModel(id);
  });
  return promise;
}

export function getActiveModelId() {
  return activeModelId;
}

export function setActiveModelId(id) {
  activeModelId = id;
}

export function getModelMetadata(modelId) {
  const id = modelId || activeModelId;
  return metaCache.get(id) || getModel(id);
}

export function getBackend() {
  return tf.getBackend();
}

/**
 * Clasifica una imagen.
 * @param {{data: Uint8Array, width: number, height: number}} image - píxeles RGBA
 * @param {string} [modelId] - opcional, usa activo si no se pasa
 * @returns {Promise<{raw: number, calibrated: number}>}
 */
export async function predictImage(image, modelId) {
  const id = modelId || activeModelId;
  const model = await loadModel(id);
  const meta = metaCache.get(id) || getModel(id);
  const temperature = meta.temperature ?? null;

  const pixels = await tf.browser.fromPixelsAsync(image);
  let input;
  let output;
  try {
    input = tf.tidy(() =>
      pixels
        .resizeBilinear([224, 224])
        .toFloat()
        .div(255)
        .expandDims(0)
    );
    output = model.predict(input);
    const raw = (await output.data())[0];
    const safe = Math.min(Math.max(raw, 1e-7), 1 - 1e-7);
    return { raw: safe, calibrated: calibrate(safe, temperature) };
  } finally {
    pixels.dispose();
    input?.dispose();
    output?.dispose();
  }
}
