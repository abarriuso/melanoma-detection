import ScoreScale from './ScoreScale';
import { useI18n } from '../i18n/context';
import { displayScore, formatTime } from '../lib/format';

function Truth({ real, isMalignant }) {
  const { t } = useI18n();
  const realMalignant = real === 'malignant';
  let outcome = 'truthHit';
  if (realMalignant && !isMalignant) outcome = 'truthMissed';
  if (!realMalignant && isMalignant) outcome = 'truthFalseAlarm';
  return (
    <>
      <strong>{t('truthLabel', realMalignant)}</strong> {t(outcome)}
    </>
  );
}

/**
 * Foto elegida y respuesta del modelo. La región existe siempre, aunque esté
 * vacía: los lectores de pantalla solo anuncian los cambios de una región
 * aria-live que ya estaba en la página.
 */
export default function ResultPanel({ photo, result, error, modelName, modelStatus, modelProgress, onClear, onRetry, panelRef }) {
  const { t, lang } = useI18n();
  const score = result ? displayScore(result.score) : null;

  let body;
  if (result) {
    body = (
      <>
        <p className={`answer ${result.isMalignant ? 'is-malignant' : 'is-benign'}`}>
          {result.isMalignant ? t('malignant') : t('benign')}
        </p>
        <p className="verdict">{t('verdict', score, result.isMalignant)}</p>
      </>
    );
  } else if (error) {
    body = (
      <>
        <p className="result-wait">{t(error.key, ...error.args)}</p>
        <button type="button" className="btn-small" onClick={onRetry}>{t('retryAnalysis')}</button>
      </>
    );
  } else if (modelStatus === 'ready') {
    body = <p className="result-wait">{t('analysing')}</p>;
  } else {
    body = (
      <>
        <p className="result-wait">{t('waitingTitle')}</p>
        <p className="verdict">{modelStatus === 'error' ? t('stalledText') : t('waitingText')}</p>
        {/* Oculto a lectores: anunciar cada punto del porcentaje es ruido. */}
        {modelStatus === 'loading' && <p className="waiting-pct" aria-hidden="true">{modelProgress} %</p>}
      </>
    );
  }

  return (
    <section
      ref={panelRef}
      className={`result ${photo ? '' : 'is-empty'}`}
      aria-label={t('resultRegion')}
      aria-live="polite"
    >
      {photo && (
        <>
          <div className="result-main">
            <img className="result-photo" src={photo.url} alt={photo.real ? t('examplePhotoAlt') : t('ownPhotoAlt')} />
            <div className="result-text">{body}</div>
          </div>
          <ScoreScale score={score} isMalignant={result?.isMalignant} />
          {photo.real && (
            <p className="truth">
              {result && <Truth real={photo.real} isMalignant={result.isMalignant} />}
            </p>
          )}
          <div className="result-foot">
            {result && <span>{t('analysedIn', modelName, formatTime(result.ms, lang))}</span>}
            <button type="button" className="link-btn" onClick={onClear}>{t('removePhoto')}</button>
          </div>
        </>
      )}
    </section>
  );
}
