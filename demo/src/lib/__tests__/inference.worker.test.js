import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';

const model = vi.hoisted(() => ({
  getBackend: vi.fn(() => 'wasm'),
  loadModel: vi.fn(),
  predictImage: vi.fn(),
  setActiveModelId: vi.fn(),
}));
vi.mock('../model', () => model);
vi.mock('@tensorflow/tfjs-backend-wasm', () => ({ setWasmPaths: vi.fn() }));

describe('worker de inferencia', () => {
  let sent;
  const ask = (data) => self.onmessage({ data });

  beforeEach(async () => {
    sent = [];
    vi.stubGlobal('postMessage', (msg) => sent.push(msg));
    vi.resetModules();
    await import('../inference.worker.js');
  });

  afterEach(() => {
    self.onmessage = null;
    vi.unstubAllGlobals();
  });

  it('informa del progreso y termina con el motor que usa', async () => {
    model.loadModel.mockImplementation(async (_id, onProgress) => onProgress(0.5));
    await ask({ id: 7, type: 'load', modelId: 'vgg16' });
    expect(model.setActiveModelId).toHaveBeenCalledWith('vgg16');
    expect(sent).toEqual([{ id: 7, progress: 0.5 }, { id: 7, value: { backend: 'wasm' } }]);
  });

  it('devuelve el resultado con el número de su petición', async () => {
    model.predictImage.mockResolvedValue({ raw: 0.2, calibrated: 0.3 });
    await ask({ id: 8, type: 'predict', modelId: 'vgg16', image: 'pixeles' });
    expect(model.predictImage).toHaveBeenCalledWith('pixeles', 'vgg16');
    expect(sent).toEqual([{ id: 8, value: { raw: 0.2, calibrated: 0.3 } }]);
  });

  it('un fallo llega como error: nadie se queda esperando', async () => {
    model.predictImage.mockRejectedValue(new Error('sin memoria'));
    await ask({ id: 9, type: 'predict' });
    await ask({ id: 10, type: 'desconocida' });
    expect(sent[0]).toEqual({ id: 9, error: 'sin memoria' });
    expect(sent[1].id).toBe(10);
    expect(sent[1].error).toBeTruthy();
  });
});
