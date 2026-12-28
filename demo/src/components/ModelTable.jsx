import { MODELS, TEST_BENIGN, TEST_MALIGNANT } from '../lib/constants';
import { useI18n } from '../i18n/context';

export default function ModelTable({ modelId }) {
  const { t } = useI18n();
  return (
    <section className="compare" aria-labelledby="compare-title">
      <h2 id="compare-title">{t('compareTitle')}</h2>
      <p>{t('compareSub', TEST_MALIGNANT + TEST_BENIGN)}</p>
      <table>
        <thead>
          <tr>
            <th scope="col">{t('colModel')}</th>
            <th scope="col">{t('colMissed')}</th>
            <th scope="col">{t('colFalseAlarms')}</th>
            <th scope="col">{t('colAuc')}</th>
            <th scope="col">{t('colSize')}</th>
          </tr>
        </thead>
        <tbody>
          {MODELS.map((m) => (
            <tr key={m.id} className={m.id === modelId ? 'is-current' : undefined}>
              <th scope="row">{m.name}</th>
              <td data-label={t('colMissed')}>{t('ofTotal', m.fn, TEST_MALIGNANT)}</td>
              <td data-label={t('colFalseAlarms')}>{t('ofTotal', m.fp, TEST_BENIGN)}</td>
              <td data-label={t('colAuc')}>{m.auc}</td>
              <td data-label={t('colSize')}>{m.sizeMB} MB</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{t('compareNote')}</p>
    </section>
  );
}
