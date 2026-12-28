import { useCallback, useEffect, useRef, useState } from 'react';

const BASE = import.meta.env.BASE_URL;
const PER_CLASS = 3;

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const toExample = (real) => (name) => ({ real, path: `${BASE}samples/${real}/${name}` });

// Primera tanda fija; las demás, al azar. En ambas se mezclan las clases:
// agrupadas, la posición delataría la etiqueta antes del análisis.
function pick({ malignant = [], benign = [] }, random) {
  const mal = (random ? shuffle(malignant) : malignant).slice(0, PER_CLASS).map(toExample('malignant'));
  const ben = (random ? shuffle(benign) : benign).slice(0, PER_CLASS).map(toExample('benign'));
  if (random) return shuffle([...mal, ...ben]);
  return [mal[0], ben[0], ben[1], mal[1], ben[2], mal[2]].filter(Boolean);
}

// ?sample=melanoma_10108.jpg abre la página con esa foto ya elegida. Solo se
// aceptan nombres que estén en el manifiesto.
function requestedSample(manifest) {
  const wanted = new URLSearchParams(window.location.search).get('sample');
  if (!wanted) return null;
  const real = ['malignant', 'benign'].find((k) => manifest[k]?.includes(wanted));
  return real ? toExample(real)(wanted) : null;
}

export function useExamples(onRequested) {
  const [manifest, setManifest] = useState(null);
  const [examples, setExamples] = useState([]);
  const onRequestedRef = useRef(onRequested);

  useEffect(() => {
    let mounted = true;
    fetch(`${BASE}samples/manifest.json`)
      .then((r) => { if (!r.ok) throw new Error(`manifest ${r.status}`); return r.json(); })
      .then((d) => {
        if (!mounted) return;
        setManifest(d);
        setExamples(pick(d, false));
        const wanted = requestedSample(d);
        if (wanted) onRequestedRef.current(wanted);
      })
      // Sin ejemplos la página sigue sirviendo para subir una foto.
      .catch((err) => console.error('Error cargando los ejemplos:', err));
    return () => { mounted = false; };
  }, []);

  const rotate = useCallback(() => {
    if (manifest) setExamples(pick(manifest, true));
  }, [manifest]);

  const hasDataset2 = Object.values(manifest ?? {}).flat().some((f) => String(f).startsWith('isic17_'));

  return { examples, rotate, hasDataset2 };
}
