import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen, fireEvent, within } from '@testing-library/react';
import App from '../App.jsx';
import { loadModel, predict } from '../lib/inference';
import { preparePhoto } from '../lib/image';

// El worker no existe en jsdom: se controla desde aquí cuándo carga o falla
// cada modelo y qué responde.
vi.mock('../lib/inference', () => ({ loadModel: vi.fn(), predict: vi.fn() }));
vi.mock('../lib/image', async (original) => ({
  ...(await original()),
  loadImage: vi.fn(async () => ({ naturalWidth: 300, naturalHeight: 300 })),
  preparePhoto: vi.fn(),
}));

const manifest = { malignant: ['melanoma_1.jpg', 'melanoma_2.jpg'], benign: ['melanoma_3.jpg', 'melanoma_4.jpg'] };
const READY = { backend: 'wasm' };

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

const result = () => screen.getByRole('region', { name: 'Result' });
const upload = (container, file) =>
  fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } });
const jpeg = () => new File([new Uint8Array(100)], 'lesion.jpg', { type: 'image/jpeg' });

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => manifest })));
    loadModel.mockReset().mockResolvedValue(READY);
    predict.mockReset().mockResolvedValue({ raw: 0.8, calibrated: 0.78 });
    preparePhoto.mockReset().mockResolvedValue({ url: 'blob:foto', el: {} });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('muestra título, botón de subir, modelos y el aviso médico una sola vez', async () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Melanoma detection');
    expect(screen.getByRole('button', { name: 'Upload a photo' })).toBeEnabled();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getAllByText(/not a medical device/i)).toHaveLength(1);
    await screen.findAllByRole('button', { name: /example photo/i });
  });

  it('analiza un ejemplo con un clic y lo compara con su etiqueta real', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Analyse example photo 1' }));
    expect(await within(result()).findByText('Malignant', { selector: '.answer' })).toBeInTheDocument();
    expect(result()).toHaveTextContent(/true label: malignant\. the model got it right/i);
  });

  it('el nombre de los ejemplos no adelanta la etiqueta', async () => {
    render(<App />);
    for (const b of await screen.findAllByRole('button', { name: /example photo/i })) {
      expect(b).not.toHaveAccessibleName(/malignant|benign/i);
    }
  });

  it('una foto elegida mientras carga el modelo espera y se analiza sola', async () => {
    const load = deferred();
    loadModel.mockReturnValue(load.promise);
    const { container } = render(<App />);
    upload(container, jpeg());
    expect(await within(result()).findByText('Photo ready')).toBeInTheDocument();
    expect(predict).not.toHaveBeenCalled();

    await act(async () => load.resolve(READY));
    expect(await within(result()).findByText('Malignant', { selector: '.answer' })).toBeInTheDocument();
    expect(predict).toHaveBeenCalledTimes(1);
  });

  it('cambiar de modelo conserva la foto y la vuelve a analizar', async () => {
    predict.mockImplementation(async (_, id) => ({ calibrated: id === 'vgg16' ? 0.2 : 0.78 }));
    const { container } = render(<App />);
    upload(container, jpeg());
    await within(result()).findByText('Malignant', { selector: '.answer' });

    fireEvent.click(screen.getByRole('radio', { name: 'VGG16' }));
    expect(screen.getByAltText('Your photo')).toBeInTheDocument();
    expect(await within(result()).findByText('Benign', { selector: '.answer' })).toBeInTheDocument();
    expect(predict).toHaveBeenLastCalledWith(expect.anything(), 'vgg16');
    expect(preparePhoto).toHaveBeenCalledTimes(1);
  });

  it('una respuesta que llega tarde del modelo anterior no pisa a la nueva', async () => {
    const late = deferred();
    predict.mockImplementation((_, id) => (id === 'vgg16' ? Promise.resolve({ calibrated: 0.2 }) : late.promise));
    const { container } = render(<App />);
    upload(container, jpeg());
    await within(result()).findByText('Analysing…');
    fireEvent.click(screen.getByRole('radio', { name: 'VGG16' }));
    await within(result()).findByText('Benign', { selector: '.answer' });
    await act(async () => late.resolve({ calibrated: 0.99 }));
    expect(within(result()).getByText('Benign', { selector: '.answer' })).toBeInTheDocument();
  });

  it('si falla la descarga, los modelos siguen activos y otro modelo sirve de salida', async () => {
    loadModel.mockImplementation((id) => (id === 'vgg16' ? Promise.resolve(READY) : Promise.reject(new Error('red'))));
    const { container } = render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/EfficientNetV2S could not be downloaded/i);
    screen.getAllByRole('radio').forEach((r) => expect(r).toBeEnabled());

    upload(container, jpeg());
    await within(result()).findByText(/when a model loads/i);
    fireEvent.click(screen.getByRole('radio', { name: 'VGG16' }));
    expect(await within(result()).findByText('Malignant', { selector: '.answer' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('«Retry» vuelve a descargar sin recargar la página ni perder la foto', async () => {
    loadModel.mockRejectedValueOnce(new Error('red'));
    const { container } = render(<App />);
    upload(container, jpeg());
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
    expect(await within(result()).findByText('Malignant', { selector: '.answer' })).toBeInTheDocument();
    expect(loadModel).toHaveBeenCalledTimes(2);
  });

  it('si falla el análisis se puede repetir', async () => {
    predict.mockRejectedValueOnce(new Error('boom'));
    const { container } = render(<App />);
    upload(container, jpeg());
    fireEvent.click(await screen.findByRole('button', { name: 'Analyse again' }));
    expect(await within(result()).findByText('Malignant', { selector: '.answer' })).toBeInTheDocument();
  });

  it('quitar la foto vacía el resultado y devuelve el foco al botón de subir', async () => {
    const { container } = render(<App />);
    upload(container, jpeg());
    fireEvent.click(await screen.findByRole('button', { name: 'Remove photo' }));
    expect(result()).toBeEmptyDOMElement();
    expect(screen.getByRole('button', { name: 'Upload a photo' })).toHaveFocus();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:foto');
  });

  it('acepta una foto soltada en cualquier punto de la página', async () => {
    render(<App />);
    const dataTransfer = { types: ['Files'], files: [jpeg()] };
    fireEvent.dragOver(document.body, { dataTransfer });
    expect(screen.getByText('Drop the photo to analyse it')).toBeInTheDocument();
    fireEvent.drop(document.body, { dataTransfer });
    expect(await within(result()).findByText('Malignant', { selector: '.answer' })).toBeInTheDocument();
  });

  it('?sample= abre la página con ese ejemplo; un nombre desconocido se ignora', async () => {
    window.history.replaceState(null, '', '/?sample=melanoma_3.jpg');
    const { unmount } = render(<App />);
    await within(result()).findByText(/true label: benign/i);
    unmount();
    window.history.replaceState(null, '', '/?sample=../../otro.jpg');
    render(<App />);
    await screen.findAllByRole('button', { name: /example photo/i });
    expect(result()).toBeEmptyDOMElement();
  });

  it('cambia a español (también un error ya visible) y lo recuerda', async () => {
    preparePhoto.mockRejectedValue(Object.assign(new Error(), { key: 'errFormat', args: [] }));
    const { container } = render(<App />);
    expect(document.documentElement.lang).toBe('en');
    upload(container, new File(['x'], 'a.pdf', { type: 'application/pdf' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/unsupported format/i);

    fireEvent.click(screen.getByRole('button', { name: 'Ver en español' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Detección de melanoma');
    expect(screen.getByRole('alert')).toHaveTextContent(/formato no admitido/i);
    expect(document.documentElement.lang).toBe('es');
    expect(localStorage.getItem('lang')).toBe('es');
  });

  it('el aviso da los falsos negativos del modelo elegido', async () => {
    render(<App />);
    expect(screen.getByText(/EfficientNetV2S missed 37 of 371 melanomas \(10%\)/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'VGG16' }));
    expect(await screen.findByText(/VGG16 missed 65 of 371 melanomas \(18%\)/)).toBeInTheDocument();
  });

  it('usa el modelo por defecto si el guardado ya no existe', async () => {
    localStorage.setItem('modelId', '"modelo_inexistente"');
    render(<App />);
    expect(screen.getByRole('radio', { name: 'EfficientNetV2S' })).toBeChecked();
    await screen.findAllByRole('button', { name: /example photo/i });
  });
});
