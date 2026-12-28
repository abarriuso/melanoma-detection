import { UMBRAL } from './constants';

/**
 * Puntuación entera de 0 a 100 que nunca contradice a la respuesta: 0,497 se
 * redondearía a 50, que en la escala significa «maligno», así que se queda en 49.
 */
export function displayScore(score) {
  const rounded = Math.round(score * 100);
  return score < UMBRAL ? Math.min(rounded, UMBRAL * 100 - 1) : rounded;
}

/** Tiempo legible: «120 ms» o «3,4 s», con el separador decimal del idioma. */
export function formatTime(ms, lang) {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
}
