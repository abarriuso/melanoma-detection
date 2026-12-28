// Preparación de la foto elegida por el usuario antes de analizarla.
// Los errores se lanzan como PhotoError { key, args }: la clave del texto en
// strings.js, para que el mensaje siga al idioma aunque ya esté en pantalla.

// Lo que se ofrece en el selector. Al no incluir HEIC, el iPhone convierte sus
// fotos a JPEG por su cuenta.
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 30 * 1024 * 1024;
const MIN_SIDE = 16;
// Las fotos mayores se reducen a este lado. El modelo mira 224×224: enviarle
// una foto de móvil entera no aporta detalle y gasta cientos de MB de memoria.
export const MAX_SIDE = 1024;
// Tope de seguridad: un PNG de pocos MB puede declarar dimensiones enormes y
// agotar la memoria al decodificarlo.
const MAX_PIXELS = 120_000_000;

export class PhotoError extends Error {
  constructor(key, ...args) {
    super(key);
    this.name = 'PhotoError';
    this.key = key;
    this.args = args;
  }
}

/** Carga una URL en un <img> y espera a que esté decodificada. */
export function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new PhotoError('errDecode'));
    img.src = url;
  });
}

/** Tamaño final de una foto: igual si cabe, reducido en proporción si no. */
export function fitSize(w, h) {
  const longest = Math.max(w, h);
  if (longest <= MAX_SIDE) return { w, h, reduced: false };
  const k = MAX_SIDE / longest;
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)), reduced: true };
}

function reduce(img, w, h) {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new PhotoError('errDecode'));
      return;
    }
    // JPEG no tiene transparencia: sin fondo, saldría negro.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new PhotoError('errDecode'))),
      'image/jpeg',
      0.95,
    );
  });
}

/**
 * Valida un fichero y devuelve la foto lista para mostrar y analizar.
 * Quien la recibe debe revocar `url` cuando deje de usarla.
 * @param {File} file
 * @returns {Promise<{url: string, el: HTMLImageElement}>}
 */
export async function preparePhoto(file) {
  // Algunos gestores de archivos de Android no informan del tipo: en ese caso,
  // y con cualquier otra imagen, decide el navegador al intentar abrirla.
  if (file.type && !file.type.startsWith('image/')) throw new PhotoError('errFormat');
  if (file.size > MAX_FILE_BYTES) {
    throw new PhotoError('errTooBigMB', (file.size / (1024 * 1024)).toFixed(1));
  }

  const url = URL.createObjectURL(file);
  let keep = false;
  try {
    const el = await loadImage(url);
    const { naturalWidth: w, naturalHeight: h } = el;
    if (w < MIN_SIDE || h < MIN_SIDE) throw new PhotoError('errTooSmallPx', w, h);
    if (w * h > MAX_PIXELS) throw new PhotoError('errTooBigPx', w, h);

    const size = fitSize(w, h);
    if (!size.reduced) {
      keep = true;
      return { url, el };
    }

    const smallUrl = URL.createObjectURL(await reduce(el, size.w, size.h));
    try {
      return { url: smallUrl, el: await loadImage(smallUrl) };
    } catch (err) {
      URL.revokeObjectURL(smallUrl);
      throw err;
    }
  } finally {
    if (!keep) URL.revokeObjectURL(url);
  }
}

/**
 * Píxeles RGBA de la foto, para enviarlos al worker (que no puede leer un <img>).
 * @param {HTMLImageElement} el
 */
export function readPixels(el) {
  const { w: width, h: height } = fitSize(el.naturalWidth, el.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(el, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  return { data: new Uint8Array(data.buffer), width, height };
}
