import { useCallback, useEffect, useRef } from 'react';
import { getModel, GITHUB_USER, REPO_NAME, TEST_MALIGNANT } from './lib/constants';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useModel } from './hooks/useModel';
import { useImageAnalysis } from './hooks/useImageAnalysis';
import { useExamples } from './hooks/useExamples';
import { useFileDrop } from './hooks/useFileDrop';
import { registerServiceWorker } from './lib/pwa';
import UploadButton from './components/UploadButton';
import ResultPanel from './components/ResultPanel';
import ModelPicker from './components/ModelPicker';
import ExampleGallery from './components/ExampleGallery';
import ModelTable from './components/ModelTable';
import Footer from './components/Footer';
import ErrorBoundary from './ErrorBoundary';
import I18nProvider from './i18n/I18nProvider';
import { useI18n } from './i18n/context';

const REPO_URL = `https://github.com/${GITHUB_USER}/${REPO_NAME}`;

export default function App() {
  return (
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  );
}

function Header() {
  const { lang, setLang, t } = useI18n();
  const other = lang === 'en' ? 'es' : 'en';
  return (
    <header className="header">
      <nav aria-label={t('navLabel')}>
        <a href={REPO_URL} target="_blank" rel="noreferrer">{t('navCode')}</a>
        <a
          href={`${REPO_URL}/blob/main/notebooks/entrenamiento_conjunto_kaggle.ipynb`}
          target="_blank"
          rel="noreferrer"
        >
          {t('navNotebook')}
        </a>
      </nav>
      <button
        type="button"
        className="link-btn"
        lang={other}
        aria-label={t('switchToLabel')}
        onClick={() => setLang(other)}
      >
        {t('switchTo')}
      </button>
    </header>
  );
}

function AppContent() {
  const { t } = useI18n();

  // getModel devuelve el modelo por defecto si el id guardado ya no existe.
  const [storedId, setStoredId] = useLocalStorage('modelId', 'efficientnetv2s');
  const model = getModel(storedId);

  const { status, progress, slow, retry: retryModel } = useModel(model.id);
  const {
    photo,
    photoError,
    result,
    analysisError,
    selectExample,
    selectFile,
    clear,
    retry: retryAnalysis,
  } = useImageAnalysis({ modelId: model.id, modelReady: status === 'ready' });
  const { examples, rotate, hasDataset2 } = useExamples(selectExample);
  const dragging = useFileDrop(selectFile);

  useEffect(() => {
    if (status !== 'loading') registerServiceWorker();
  }, [status]);

  // Al elegir una foto, el resultado se lleva a la vista. En el móvil se pone
  // arriba del todo, para que quepan debajo la escala y las demás fotos; en
  // pantallas anchas ya suele verse y `nearest` no mueve nada.
  const panelRef = useRef(null);
  const uploadRef = useRef(null);
  const photoUrl = photo?.url;
  useEffect(() => {
    if (!photoUrl) return;
    const is = (query) => !!window.matchMedia?.(query).matches;
    panelRef.current?.scrollIntoView?.({
      block: is('(max-width: 47.99rem)') ? 'start' : 'nearest',
      behavior: is('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth',
    });
  }, [photoUrl]);

  const handleClear = useCallback(() => {
    clear();
    // El botón pulsado desaparece: el foco pasa a la siguiente acción útil.
    uploadRef.current?.focus();
  }, [clear]);

  const missedPct = Math.round((model.fn / TEST_MALIGNANT) * 100);

  return (
    <div className="page">
      <a href="#main-content" className="skip-link">{t('skipLink')}</a>
      <Header />

      <main id="main-content">
        <ErrorBoundary>
          <div className={`tool ${photo ? 'has-photo' : ''}`}>
            <div className="tool-main">
              <h1>{t('title')}</h1>
              <p className="intro">{t('intro')}</p>
              <UploadButton onFile={selectFile} buttonRef={uploadRef} />
              {photoError && (
                <p className="alert" role="alert">{t(photoError.key, ...photoError.args)}</p>
              )}
              <ResultPanel
                panelRef={panelRef}
                photo={photo}
                result={result}
                error={analysisError}
                modelName={model.name}
                modelStatus={status}
                modelProgress={progress}
                onClear={handleClear}
                onRetry={retryAnalysis}
              />
            </div>

            <ExampleGallery
              examples={examples}
              selected={photoUrl}
              onSelect={selectExample}
              onRotate={rotate}
            />

            <div className="tool-side">
              <ModelPicker
                model={model}
                status={status}
                progress={progress}
                slow={slow}
                onChange={setStoredId}
                onRetry={retryModel}
              />
              <p className="notice">{t('notice', model.name, model.fn, TEST_MALIGNANT, missedPct)}</p>
            </div>
          </div>

          <ModelTable modelId={model.id} />
        </ErrorBoundary>
      </main>

      <Footer hasExamplesDataset2={hasDataset2} />

      {dragging && <div className="drop-overlay" aria-hidden="true">{t('dropHere')}</div>}
    </div>
  );
}
