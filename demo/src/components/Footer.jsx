import { GITHUB_USER, REPO_NAME, DATASET_URL, EXAMPLES_DATASET2_NAME, EXAMPLES_DATASET2_URL } from '../lib/constants';
import { useI18n } from '../i18n/context';

export default function Footer({ hasExamplesDataset2 }) {
  const { t } = useI18n();
  return (
    <footer className="footer">
      <p>
        <a href={`https://github.com/${GITHUB_USER}`} target="_blank" rel="noreferrer">Adrián Barriuso Pizarro</a>
      </p>
      <p>
        <a href={`https://github.com/${GITHUB_USER}/${REPO_NAME}`} target="_blank" rel="noreferrer">
          {t('sourceCode')}
        </a>
      </p>
      <p>
        {hasExamplesDataset2 ? t('trainingDataset') : t('dataset')}:{' '}
        <a href={DATASET_URL} target="_blank" rel="noreferrer">{t('datasetName')}</a>, CC0
      </p>
      {hasExamplesDataset2 && (
        <p>
          {t('examplesAlso')}{' '}
          <a href={EXAMPLES_DATASET2_URL} target="_blank" rel="noreferrer">{EXAMPLES_DATASET2_NAME}</a>, CC0
        </p>
      )}
    </footer>
  );
}
