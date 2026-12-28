import { describe, it, expect } from 'vitest';
import { displayScore, formatTime } from '../format';

describe('displayScore', () => {
  it('redondea a un entero de 0 a 100', () => {
    expect(displayScore(0)).toBe(0);
    expect(displayScore(0.783)).toBe(78);
    expect(displayScore(1)).toBe(100);
  });

  it('nunca contradice a la respuesta en el umbral', () => {
    expect(displayScore(0.4999)).toBe(49); // benigno
    expect(displayScore(0.5)).toBe(50); // maligno
  });
});

describe('formatTime', () => {
  it('usa milisegundos o segundos con el decimal del idioma', () => {
    expect(formatTime(120, 'es')).toBe('120 ms');
    expect(formatTime(3420, 'en')).toBe('3.4 s');
    expect(formatTime(3420, 'es')).toBe('3,4 s');
  });
});
