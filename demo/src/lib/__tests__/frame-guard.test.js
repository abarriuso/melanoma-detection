import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const code = readFileSync('public/frame-guard.js', 'utf8');

/** Ejecuta el script con un window y un document de mentira. */
function run(window) {
  const document = { documentElement: { style: {} } };
  new Function('window', 'document', code)(window, document);
  return document.documentElement.style.display;
}

describe('frame-guard', () => {
  it('no hace nada si la página se abre directamente', () => {
    const self = {};
    expect(run({ self, top: self })).toBeUndefined();
  });

  it('enmarcada, se oculta y sale del marco', () => {
    const top = {};
    const here = 'https://abarriuso.github.io/melanoma-detection/';
    expect(run({ self: { location: here }, top })).toBe('none');
    expect(top.location).toBe(here);
  });

  it('si no la dejan salir, se queda oculta', () => {
    const top = { set location(_) { throw new Error('SecurityError'); } };
    expect(run({ self: { location: 'x' }, top })).toBe('none');
  });
});
