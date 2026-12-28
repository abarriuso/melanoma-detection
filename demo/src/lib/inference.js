// Lado de la página del worker de inferencia: convierte sus mensajes en
// promesas. Es lo único que la interfaz conoce de TF.js.
import { readPixels } from './image';

const TIMEOUT_MS = 60_000;
// Sin WebAssembly el análisis es lentísimo, pero termina.
const SLOW_TIMEOUT_MS = 10 * 60_000;

let worker = null;
let lastId = 0;
let slow = false;
const pending = new Map();

function startWorker() {
  const w = new Worker(new URL('./inference.worker.js', import.meta.url), { type: 'module' });
  w.onmessage = ({ data: { id, progress, value, error } }) => {
    const call = pending.get(id);
    if (!call) return;
    if (progress !== undefined) {
      call.onProgress?.(progress);
      return;
    }
    pending.delete(id);
    if (error !== undefined) call.reject(new Error(error));
    else call.resolve(value);
  };
  // El script no llegó (sin red) o el worker murió: se rechaza lo que esperaba
  // respuesta y el siguiente intento arranca uno nuevo.
  w.onerror = (event) => {
    w.terminate();
    worker = null;
    for (const call of pending.values()) call.reject(new Error(event.message || 'worker'));
    pending.clear();
  };
  return w;
}

function call(type, payload, { onProgress, transfer = [] } = {}) {
  worker ??= startWorker();
  const id = ++lastId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, onProgress });
    worker.postMessage({ id, type, ...payload }, transfer);
  });
}

/**
 * @param {string} modelId
 * @param {(fraction: number) => void} [onProgress]
 * @returns {Promise<{backend: string}>}
 */
export async function loadModel(modelId, onProgress) {
  const info = await call('load', { modelId }, { onProgress });
  slow = info.backend === 'cpu';
  return info;
}

/**
 * @param {HTMLImageElement} el
 * @param {string} modelId
 * @returns {Promise<{raw: number, calibrated: number}>}
 */
export async function predict(el, modelId) {
  const image = readPixels(el);
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), slow ? SLOW_TIMEOUT_MS : TIMEOUT_MS);
  });
  try {
    return await Promise.race([
      call('predict', { modelId, image }, { transfer: [image.data.buffer] }),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}
