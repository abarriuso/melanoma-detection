import { describe, it, expect } from 'vitest';
import { UMBRAL, DATASET_URL, GITHUB_USER, REPO_NAME, MODELS, TEST_MALIGNANT, TEST_BENIGN } from '../constants';
import { STRINGS } from '../strings';

describe('constants', () => {
  it('UMBRAL is 0.5', () => {
    expect(UMBRAL).toBe(0.5);
  });

  it('English and Spanish strings define the same keys with the same kind of value', () => {
    const shape = (dict) => Object.keys(dict).sort().map((k) => `${k}:${typeof dict[k]}`);
    expect(shape(STRINGS.es)).toEqual(shape(STRINGS.en));
  });

  it.each(MODELS)('$name: los recuentos de errores cuadran con sensibilidad, especificidad y exactitud', (m) => {
    const tp = TEST_MALIGNANT - m.fn;
    const tn = TEST_BENIGN - m.fp;
    expect(tp / TEST_MALIGNANT).toBeCloseTo(m.sens, 3);
    expect(tn / TEST_BENIGN).toBeCloseTo(m.spec, 2);
    expect((tp + tn) / (TEST_MALIGNANT + TEST_BENIGN)).toBeCloseTo(m.accuracy, 2);
  });

  it('DATASET_URL is a valid URL', () => {
    expect(DATASET_URL).toMatch(/^https?:\/\//);
  });

  it('GITHUB_USER defaults to abarriuso', () => {
    expect(GITHUB_USER).toBe('abarriuso');
  });

  it('REPO_NAME defaults to melanoma-detection', () => {
    expect(REPO_NAME).toBe('melanoma-detection');
  });
});
