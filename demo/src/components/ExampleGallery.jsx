import { useI18n } from '../i18n/context';

export default function ExampleGallery({ examples, selected, onSelect, onRotate }) {
  const { t } = useI18n();
  if (examples.length === 0) return null;

  return (
    <section className="examples" aria-labelledby="examples-title">
      <div className="examples-head">
        <h2 id="examples-title">{t('examplesTitle')}</h2>
        <button type="button" className="link-btn" onClick={onRotate}>{t('examplesMore')}</button>
        <p>{t('examplesSub')}</p>
      </div>
      {/* La etiqueta real no se adelanta ni en pantalla ni en el nombre
          accesible: se descubre con el resultado. */}
      <div className="examples-grid" role="group" aria-label={t('examplesGroup')}>
        {examples.map((ex, i) => (
          <button
            key={ex.path}
            type="button"
            className="example"
            aria-pressed={ex.path === selected}
            aria-label={t('exampleName', i + 1)}
            onClick={() => onSelect(ex)}
          >
            <img src={ex.path} alt="" width="300" height="300" />
          </button>
        ))}
      </div>
    </section>
  );
}
