import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, renderHook } from '@testing-library/react';
import { useFileDrop } from '../useFileDrop';

const photo = new File(['x'], 'lunar.jpg', { type: 'image/jpeg' });
const withFile = { dataTransfer: { types: ['Files'], files: [photo] } };
const withText = { dataTransfer: { types: ['text/plain'], files: [] } };

describe('useFileDrop', () => {
  it('avisa mientras se arrastra una foto y la entrega al soltarla', () => {
    const onFile = vi.fn();
    const { result } = renderHook(() => useFileDrop(onFile));
    // fireEvent devuelve false si se llamó a preventDefault: sin eso, el
    // navegador abandonaría la página para abrir la foto.
    let kept;
    act(() => { kept = fireEvent.dragOver(document.body, withFile); });
    expect(kept).toBe(false);
    expect(result.current).toBe(true);
    act(() => { kept = fireEvent.drop(document.body, withFile); });
    expect(kept).toBe(false);
    expect(result.current).toBe(false);
    expect(onFile).toHaveBeenCalledExactlyOnceWith(photo);
  });

  it('deja en paz el texto que se arrastra', () => {
    const onFile = vi.fn();
    const { result } = renderHook(() => useFileDrop(onFile));
    act(() => { expect(fireEvent.dragOver(document.body, withText)).toBe(true); });
    act(() => { expect(fireEvent.drop(document.body, withText)).toBe(true); });
    expect(result.current).toBe(false);
    expect(onFile).not.toHaveBeenCalled();
  });

  it('solo deja de avisar al salir de la ventana, no al cambiar de elemento', () => {
    const { result } = renderHook(() => useFileDrop(() => {}));
    act(() => { fireEvent.dragOver(document.body, withFile); });
    // jsdom no tiene DragEvent: MouseEvent sí lleva relatedTarget.
    const leave = (relatedTarget) => act(() => { window.dispatchEvent(new MouseEvent('dragleave', { relatedTarget })); });
    leave(document.body);
    expect(result.current).toBe(true);
    leave(null);
    expect(result.current).toBe(false);
  });

  it('usa siempre la última función y se retira al desmontar', () => {
    const [first, second] = [vi.fn(), vi.fn()];
    const { rerender, unmount } = renderHook(({ fn }) => useFileDrop(fn), { initialProps: { fn: first } });
    rerender({ fn: second });
    act(() => { fireEvent.drop(document.body, withFile); });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    unmount();
    fireEvent.drop(document.body, withFile);
    expect(second).toHaveBeenCalledTimes(1);
  });
});
