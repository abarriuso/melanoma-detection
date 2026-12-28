// Worker de inferencia: descarga el modelo y analiza las fotos en segundo
// plano, para que la página responda al dedo mientras tanto.
import { setWasmPaths } from '@tensorflow/tfjs-backend-wasm';
import wasmUrl from '@tensorflow/tfjs-backend-wasm/wasm-out/tfjs-backend-wasm.wasm?url';
import wasmSimdUrl from '@tensorflow/tfjs-backend-wasm/wasm-out/tfjs-backend-wasm-simd.wasm?url';
import { getBackend, loadModel, predictImage, setActiveModelId } from './model';

// TF.js exige una ruta para cada variante. La de hilos necesita cabeceras HTTP
// (COOP/COEP) que GitHub Pages no puede enviar: el navegador nunca la elige,
// así que apunta a la normal en vez de publicar otro binario.
setWasmPaths({
  'tfjs-backend-wasm.wasm': wasmUrl,
  'tfjs-backend-wasm-simd.wasm': wasmSimdUrl,
  'tfjs-backend-wasm-threaded-simd.wasm': wasmSimdUrl,
});

const actions = {
  async load({ modelId }, onProgress) {
    setActiveModelId(modelId);
    await loadModel(modelId, onProgress);
    return { backend: getBackend() };
  },
  predict: ({ modelId, image }) => predictImage(image, modelId),
};

self.onmessage = async ({ data: { id, type, ...payload } }) => {
  try {
    const value = await actions[type](payload, (progress) => self.postMessage({ id, progress }));
    self.postMessage({ id, value });
  } catch (err) {
    self.postMessage({ id, error: err?.message || String(err) });
  }
};
