import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ResultPanel from '../components/ResultPanel';

const result = (score) => ({ score, isMalignant: score >= 0.5, ms: 120 });
const photo = (real) => ({ url: 'foto.jpg', real, el: {} });
const show = (props) => render(<ResultPanel modelName="VGG16" modelStatus="ready" {...props} />);

describe('ResultPanel', () => {
  it('la región existe antes que el resultado, para que se anuncie al llegar (F-03)', () => {
    const { rerender } = show({ photo: null });
    const region = screen.getByRole('region', { name: /result/i });
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toBeEmptyDOMElement();
    rerender(<ResultPanel modelName="VGG16" modelStatus="ready" photo={photo(null)} result={result(0.87)} />);
    expect(screen.getByRole('region', { name: /result/i })).toBe(region);
    expect(region).toHaveTextContent(/malignant/i);
  });

  it('explica la puntuación y la sitúa en la escala con el umbral en 50', () => {
    show({ photo: photo(null), result: result(0.87) });
    expect(screen.getByText(/scores this photo 87 out of 100/i)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Score: 87 out of 100. The threshold is 50.' })).toBeInTheDocument();
  });

  it.each([
    ['malignant', 0.9, /true label: malignant\. the model got it right/i],
    ['benign', 0.1, /true label: benign\. the model got it right/i],
    ['malignant', 0.1, /true label: malignant\. .*missed a melanoma/i],
    ['benign', 0.9, /true label: benign\. .*false alarm/i],
  ])('compara un ejemplo %s con puntuación %s con su etiqueta real', (real, score, text) => {
    show({ photo: photo(real), result: result(score) });
    expect(screen.getByRole('region', { name: /result/i })).toHaveTextContent(text);
  });

  it('en una foto propia no hay etiqueta real que mostrar', () => {
    show({ photo: photo(null), result: result(0.9) });
    expect(screen.queryByText(/true label/i)).not.toBeInTheDocument();
  });
});
