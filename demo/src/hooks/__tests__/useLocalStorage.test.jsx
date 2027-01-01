import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useLocalStorage } from '../useLocalStorage';

describe('useLocalStorage', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('guarda el valor y lo recupera en la siguiente visita', () => {
    const { result, unmount } = renderHook(() => useLocalStorage('tema', 'claro'));
    expect(result.current[0]).toBe('claro');
    act(() => result.current[1]('oscuro'));
    unmount();
    expect(renderHook(() => useLocalStorage('tema', 'claro')).result.current[0]).toBe('oscuro');
  });

  it('acepta una función del valor anterior', () => {
    const { result } = renderHook(() => useLocalStorage('n', 1));
    act(() => result.current[1]((n) => n + 1));
    act(() => result.current[1]((n) => n * 10));
    expect(result.current[0]).toBe(20);
    expect(localStorage.getItem('n')).toBe('20');
  });

  it('un valor guardado que no se entiende no rompe la página', () => {
    localStorage.setItem('tema', '{roto');
    expect(renderHook(() => useLocalStorage('tema', 'claro')).result.current[0]).toBe('claro');
  });

  it('sin almacenamiento la preferencia vale durante la visita', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('lleno'); });
    const { result } = renderHook(() => useLocalStorage('tema', 'claro'));
    act(() => result.current[1]('oscuro'));
    expect(result.current[0]).toBe('oscuro');
  });
});
