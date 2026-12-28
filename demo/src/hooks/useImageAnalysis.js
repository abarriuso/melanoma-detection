import { useState, useCallback, useRef, useEffect } from 'react';
import { UMBRAL } from '../lib/constants';
import { loadImage, preparePhoto } from '../lib/image';
import { predict } from '../lib/inference';

const asError = (err) => ({ key: err?.key ?? 'errDecode', args: err?.args ?? [] });

/**
 * Foto elegida y su análisis.
 *
 * El análisis no se lanza a mano: es consecuencia de tener una foto lista y
 * un modelo cargado. Así, una foto elegida antes de tiempo espera su turno, y
 * al cambiar de modelo la misma foto se vuelve a analizar sola.
 */
export function useImageAnalysis({ modelId, modelReady }) {
  // { url, real, el }: `real` es la etiqueta del dataset (solo en ejemplos);
  // `el` es la imagen ya decodificada, null mientras se abre.
  const [photo, setPhoto] = useState(null);
  const [photoError, setPhotoError] = useState(null);
  // Desenlace del último análisis, con la foto y el modelo a los que
  // pertenece: si alguno cambia, deja de mostrarse al instante.
  const [outcome, setOutcome] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const pickRef = useRef(0);

  const url = photo?.url;
  useEffect(() => () => {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
  }, [url]);

  const selectExample = useCallback(async ({ path, real }) => {
    const pick = ++pickRef.current;
    const opening = { url: path, real, el: null };
    setPhotoError(null);
    setPhoto(opening);
    // Se compara con la foto en pantalla, no con el último intento: si
    // entremedias se elige un fichero inválido, el ejemplo sigue su curso.
    try {
      const el = await loadImage(path);
      setPhoto((now) => (now === opening ? { ...opening, el } : now));
    } catch (err) {
      setPhoto((now) => (now === opening ? null : now));
      if (pick === pickRef.current) setPhotoError(asError(err));
    }
  }, []);

  const selectFile = useCallback(async (file) => {
    if (!file) return;
    const pick = ++pickRef.current;
    setPhotoError(null);
    try {
      const ready = await preparePhoto(file);
      if (pick === pickRef.current) setPhoto({ ...ready, real: null });
      else URL.revokeObjectURL(ready.url); // llegó tarde: ya hay otra foto
    } catch (err) {
      if (pick === pickRef.current) setPhotoError(asError(err));
    }
  }, []);

  const clear = useCallback(() => {
    pickRef.current++;
    setPhoto(null);
    setPhotoError(null);
    setOutcome(null);
  }, []);

  const retry = useCallback(() => {
    setOutcome(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!photo?.el || !modelReady) return undefined;
    let current = true;
    const finish = (rest) => current && setOutcome({ photo, modelId, ...rest });
    const t0 = performance.now();
    predict(photo.el, modelId)
      .then(({ calibrated }) => finish({
        result: {
          score: calibrated,
          isMalignant: calibrated >= UMBRAL,
          ms: Math.round(performance.now() - t0),
        },
      }))
      .catch((err) => {
        console.error('Error en la predicción:', err);
        finish({ error: { key: err?.message === 'timeout' ? 'errTimeout' : 'errAnalyze', args: [] } });
      });
    return () => { current = false; };
  }, [photo, modelReady, modelId, attempt]);

  const settled = outcome && outcome.photo === photo && outcome.modelId === modelId ? outcome : null;

  return {
    photo,
    photoError,
    result: settled?.result ?? null,
    analysisError: settled?.error ?? null,
    selectExample,
    selectFile,
    clear,
    retry,
  };
}
