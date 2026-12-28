import { useState, useEffect, useCallback } from 'react';
import { loadModel } from '../lib/inference';

const LOADING = { status: 'loading', progress: 0, slow: false };

export function useModel(modelId) {
  const [attempt, setAttempt] = useState(0);
  // El estado recuerda a qué carga pertenece. Al cambiar de modelo, el del
  // anterior deja de contar en ese mismo render: nunca hay un instante en el
  // que el modelo nuevo parezca listo por culpa del viejo.
  const key = `${modelId}#${attempt}`;
  const [state, setState] = useState({ key, ...LOADING });

  useEffect(() => {
    let current = true;
    const update = (patch) => current && setState({ key, ...LOADING, ...patch });

    loadModel(modelId, (p) => update({ progress: Math.round(p * 100) }))
      .then(({ backend }) => update({ status: 'ready', progress: 100, slow: backend === 'cpu' }))
      .catch((err) => {
        console.error('Error cargando el modelo:', err);
        update({ status: 'error' });
      });

    return () => { current = false; };
  }, [modelId, key]);

  const { status, progress, slow } = state.key === key ? state : LOADING;

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { status, progress, slow, retry };
}
