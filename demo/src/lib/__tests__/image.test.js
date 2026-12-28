import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fitSize, preparePhoto, MAX_SIDE } from '../image';

describe('fitSize', () => {
  it('no toca las fotos que ya caben', () => {
    expect(fitSize(300, 300)).toEqual({ w: 300, h: 300, reduced: false });
    expect(fitSize(MAX_SIDE, 10)).toEqual({ w: MAX_SIDE, h: 10, reduced: false });
  });

  it('reduce las grandes sin deformarlas, en horizontal y en vertical', () => {
    expect(fitSize(5712, 4284)).toEqual({ w: 1024, h: 768, reduced: true });
    expect(fitSize(4284, 5712)).toEqual({ w: 768, h: 1024, reduced: true });
  });

  it('una foto muy alargada conserva al menos un píxel', () => {
    expect(fitSize(20000, 16)).toEqual({ w: 1024, h: 1, reduced: true });
  });
});

describe('preparePhoto', () => {
  let size;
  let created;
  let revoked;
  const file = (type = 'image/jpeg', bytes = 100) => new File([new Uint8Array(bytes)], 'foto', { type });

  beforeEach(() => {
    size = { w: 224, h: 224 };
    created = [];
    revoked = [];
    // jsdom no decodifica imágenes ni dibuja en canvas: se simulan.
    vi.stubGlobal('Image', class {
      set src(url) {
        [this.naturalWidth, this.naturalHeight] = url === 'blob:1' ? [size.w, size.h] : [1024, 768];
        setTimeout(() => (size.broken ? this.onerror() : this.onload()), 0);
      }
    });
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => { created.push(b); return `blob:${created.length}`; });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation((u) => revoked.push(u));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn(), drawImage: vi.fn() });
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function toBlob(done) {
      done(new Blob([`${this.width}x${this.height}`], { type: 'image/jpeg' }));
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('acepta una foto de 5712×4284 reducida y libera la original', async () => {
    size = { w: 5712, h: 4284 };
    const photo = await preparePhoto(file());
    expect(photo.url).toBe('blob:2');
    expect(await created[1].text()).toBe('1024x768');
    expect(revoked).toEqual(['blob:1']);
  });

  it('usa tal cual una foto que ya cabe', async () => {
    const photo = await preparePhoto(file());
    expect(photo.url).toBe('blob:1');
    expect(revoked).toEqual([]);
  });

  it('acepta un fichero sin tipo (gestores de archivos de Android)', async () => {
    await expect(preparePhoto(file(''))).resolves.toMatchObject({ url: 'blob:1' });
  });

  it.each([
    ['un PDF', file('application/pdf'), {}, 'errFormat', []],
    ['más de 30 MB', file('image/jpeg', 31 * 1024 * 1024), {}, 'errTooBigMB', ['31.0']],
    ['menos de 16 px', file(), { w: 8, h: 300 }, 'errTooSmallPx', [8, 300]],
    ['dimensiones que agotarían la memoria', file(), { w: 30000, h: 30000 }, 'errTooBigPx', [30000, 30000]],
    ['un fichero corrupto', file(), { broken: true }, 'errDecode', []],
  ])('rechaza %s', async (_, f, dims, key, args) => {
    size = { ...size, ...dims };
    await expect(preparePhoto(f)).rejects.toMatchObject({ key, args });
    expect(revoked).toHaveLength(created.length); // nada queda sin liberar
  });
});
