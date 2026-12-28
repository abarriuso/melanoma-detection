import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../image', () => ({ readPixels: () => ({ data: new Uint8Array(4), width: 1, height: 1 }) }));

describe('cliente del worker de inferencia', () => {
  let workers;
  let lib;

  beforeEach(async () => {
    workers = [];
    vi.stubGlobal('Worker', class {
      constructor() {
        this.sent = [];
        this.terminate = vi.fn();
        workers.push(this);
      }
      postMessage(msg) { this.sent.push(msg); }
    });
    vi.resetModules();
    lib = await import('../inference');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('comunica el progreso y resuelve cuando el modelo está listo', async () => {
    const onProgress = vi.fn();
    const loading = lib.loadModel('vgg16', onProgress);
    const [w] = workers;
    const { id } = w.sent[0];
    w.onmessage({ data: { id, progress: 0.4 } });
    w.onmessage({ data: { id, value: { backend: 'wasm' } } });
    await expect(loading).resolves.toEqual({ backend: 'wasm' });
    expect(onProgress).toHaveBeenCalledWith(0.4);
  });

  it('un error del worker rechaza solo la petición afectada', async () => {
    const a = lib.loadModel('vgg16');
    const b = lib.loadModel('resnet50v2');
    const [w] = workers;
    w.onmessage({ data: { id: w.sent[0].id, error: 'sin red' } });
    w.onmessage({ data: { id: w.sent[1].id, value: { backend: 'wasm' } } });
    await expect(a).rejects.toThrow('sin red');
    await expect(b).resolves.toBeDefined();
    expect(workers).toHaveLength(1);
  });

  it('si el worker no arranca, el siguiente intento crea uno nuevo', async () => {
    const loading = lib.loadModel('vgg16');
    workers[0].onerror({ message: 'no se pudo cargar el script' });
    await expect(loading).rejects.toThrow('no se pudo cargar');
    expect(workers[0].terminate).toHaveBeenCalled();
    lib.loadModel('vgg16');
    expect(workers).toHaveLength(2);
  });

  it('un análisis que no responde termina en «timeout»', async () => {
    vi.useFakeTimers();
    const result = expect(lib.predict({}, 'vgg16')).rejects.toThrow('timeout');
    await vi.advanceTimersByTimeAsync(60_000);
    await result;
  });
});
