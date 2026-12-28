import { MODELS } from '../lib/constants';
import { useI18n } from '../i18n/context';

/**
 * Selector de modelo y estado de su descarga. Nunca se deshabilita: si un
 * modelo no se puede descargar, elegir otro es justo la salida.
 */
export default function ModelPicker({ model, status, progress, slow, onChange, onRetry }) {
  const { t } = useI18n();
  const loading = status === 'loading';
  return (
    <div className="models">
      <fieldset className="model-picker">
        <legend>{t('modelLegend')}</legend>
        <div className="model-options">
          {MODELS.map((m) => (
            <label key={m.id} className="model-option">
              <input
                type="radio"
                name="modelId"
                value={m.id}
                checked={m.id === model.id}
                onChange={() => onChange(m.id)}
              />
              <span data-name={m.name}>{m.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {loading && (
        <div
          className="model-progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-label={t('modelLoading', model.name, progress)}
        >
          <span className="model-progress-bar"><span style={{ width: `${progress}%` }} /></span>
          <span aria-hidden="true">
            {progress >= 100 ? t('modelPreparing', model.name) : t('modelLoading', model.name, progress)}
          </span>
        </div>
      )}
      <p className="sr-only" role="status">{status === 'ready' ? t('modelReady', model.name) : ''}</p>
      {status === 'error' && (
        <div className="alert" role="alert">
          <p>{t('modelError', model.name)}</p>
          <button type="button" className="btn-small" onClick={onRetry}>{t('retry')}</button>
        </div>
      )}
      {status === 'ready' && slow && <p className="models-slow">{t('slow')}</p>}
    </div>
  );
}
