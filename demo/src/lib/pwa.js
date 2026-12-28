let registered = false;

/**
 * Registra el service worker (uso sin conexión). Se llama cuando el modelo ya
 * ha cargado: antes, ambos competían por la misma conexión.
 */
export function registerServiceWorker() {
  if (registered || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  registered = true;
  const base = import.meta.env.BASE_URL;
  navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch((err) => {
    // Sin service worker la página funciona igual, solo que siempre con red.
    console.warn('Service worker no registrado:', err);
  });
  // Caché de versiones anteriores de la web, con hasta 40 MB de modelos.
  globalThis.caches?.delete('models-on-demand').catch(() => {});
}
