import { useI18n } from '../i18n/context';

/**
 * Escala 0-100 con el umbral en 50. El relleno nace en el umbral y llega
 * hasta la puntuación: su lado dice la respuesta y su largo, lo clara que es.
 * Sin puntuación todavía se dibuja vacía, para que nada salte al llegar.
 */
export default function ScoreScale({ score, isMalignant }) {
  const { t } = useI18n();
  const empty = score == null;
  return (
    <div
      className={`scale ${isMalignant ? 'is-malignant' : 'is-benign'}`}
      role="img"
      aria-label={empty ? undefined : t('scaleAria', score)}
      aria-hidden={empty || undefined}
    >
      <div className="scale-track">
        {!empty && (
          <span
            className="scale-fill"
            style={{ left: `${Math.min(score, 50)}%`, width: `${Math.abs(score - 50)}%` }}
          />
        )}
        <span className="scale-threshold" />
        {!empty && <span className="scale-marker" style={{ left: `${score}%` }} />}
      </div>
      <div className="scale-legend">
        <div className="scale-numbers">
          <span>0</span>
          <span>50</span>
          <span>100</span>
        </div>
        <div className="scale-sides">
          <span>{t('scaleBenign')}</span>
          <span>{t('scaleMalignant')}</span>
        </div>
      </div>
    </div>
  );
}
