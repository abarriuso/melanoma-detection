import { useEffect, useRef, useState } from 'react';

const hasFiles = (e) => Array.from(e.dataTransfer?.types ?? []).includes('Files');

/**
 * Soltar una foto en cualquier punto de la página. Además evita que el
 * navegador abandone la página para abrir un fichero soltado fuera de sitio.
 */
export function useFileDrop(onFile) {
  const [dragging, setDragging] = useState(false);
  const onFileRef = useRef(onFile);
  useEffect(() => { onFileRef.current = onFile; }, [onFile]);

  useEffect(() => {
    const over = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDragging(true);
    };
    // relatedTarget es null solo al salir de la ventana, no al pasar de un
    // elemento a otro dentro de la página.
    const leave = (e) => { if (!e.relatedTarget) setDragging(false); };
    const drop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDragging(false);
      onFileRef.current(e.dataTransfer.files?.[0]);
    };
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, []);

  return dragging;
}
