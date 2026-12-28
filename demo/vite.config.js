import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Variables de entorno expuestas al cliente (prefijo VITE_)
// Permiten configurar usuario/repo de GitHub sin tocar el código.
// eslint-disable-next-line no-undef
const GITHUB_USER = process.env.VITE_GITHUB_USER ?? 'abarriuso';
// eslint-disable-next-line no-undef
const REPO_NAME = process.env.VITE_REPO_NAME ?? 'melanoma-detection';

// CSP solo en el build. En dev, Vite inyecta scripts y estilos inline (el
// preámbulo de React Refresh y el CSS de cada módulo) que esta política
// bloquea: `pnpm dev` salía en blanco. Para probar la app con la CSP puesta:
// `pnpm build && pnpm preview`.
function cspPlugin() {
  return {
    name: 'csp-plugin',
    apply: 'build',
    transformIndexHtml(html) {
      // style-src-elem bloquea <style> inyectados; se mantiene style-src con
      // 'unsafe-inline' como fallback porque React escribe atributos style=
      // (posición de la escala, progreso) y Firefox antiguo no soporta
      // style-src-elem.
      // Nota: frame-ancestors solo funciona vía HTTP headers, no en meta tags.
      // GitHub Pages no permite custom headers, así que usamos public/frame-guard.js.
      const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; style-src-elem 'self'; img-src 'self' blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'self'; object-src 'none'; child-src 'none'; media-src 'none'; upgrade-insecure-requests;";
      // Se inyecta justo tras <head> y no antes de </head>: una CSP en meta
      // solo aplica a lo que el parser lee DESPUÉS de encontrarla, así que
      // al final del head dejaba sin cubrir los propios <script> de Vite.
      return html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}">`);
    },
  };
}

export default defineConfig({
  define: {
    'import.meta.env.VITE_GITHUB_USER': JSON.stringify(GITHUB_USER),
    'import.meta.env.VITE_REPO_NAME': JSON.stringify(REPO_NAME),
  },
  plugins: [
    cspPlugin(),
    react(),
    // PWA: un service worker guarda la app para usarla sin conexión. Lo
    // registra src/lib/pwa.js cuando el modelo ya ha cargado, para que no
    // compita con esa descarga.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Detección de melanoma',
        short_name: 'Melanoma',
        description:
          'Proyecto académico: sube una foto dermatoscópica y una red neuronal reentrenada la clasifica sola, en el navegador. No es un dispositivo médico.',
        lang: 'es',
        start_url: `/${REPO_NAME}/`,
        scope: `/${REPO_NAME}/`,
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Sin el script de registro del plugin hay que pedirlo explícitamente.
        skipWaiting: true,
        clientsClaim: true,
        // El worker con TF.js (~1,7 MB) roza el límite por defecto de 2 MB.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,wasm,woff2}'],
        globIgnores: ['**/samples/**', '**/model/**', 'og.png'],
        // Los modelos no se precachean: el navegador ya los descarga para la
        // página, y el precache los pedía otra vez (42 MB en vez de 21 en la
        // primera visita). Se guardan al usarlos. Su URL lleva la versión, así
        // que publicar pesos nuevos no choca con los guardados.
        runtimeCaching: [
          {
            urlPattern: /\/model\/.*\.(bin|json)(\?|$)/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'models',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  // `base` prefija todas las rutas de assets con el nombre del repo.
  // Necesario porque GitHub Pages sirve en un subdirectorio:
  //   https://abarriuso.github.io/melanoma-detection/
  // Sin esto, las rutas absolutas (/assets/...) apuntarían a la raíz
  // del dominio (github.io/) y no encontrarían los archivos.
  base: `/${REPO_NAME}/`,
  build: {
    // React en su propio chunk: el navegador lo reutiliza aunque cambie el
    // código de la app. TF.js va aparte, dentro del worker de inferencia.
    rollupOptions: {
      output: { manualChunks: { react: ['react', 'react-dom', 'react-dom/client'] } },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    css: true,
    include: ['src/**/*.{test,spec}.{js,jsx}'],
  },
});
