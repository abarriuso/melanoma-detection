import React from 'react';
import ReactDOM from 'react-dom/client';
// Tipografía auto-hosteada (variable, un solo fichero para todos los pesos).
// El navegador solo descarga el subconjunto latino que usa la página.
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
