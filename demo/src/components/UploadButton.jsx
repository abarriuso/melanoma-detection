import { useRef } from 'react';
import { ACCEPTED_TYPES } from '../lib/image';
import { useI18n } from '../i18n/context';

export default function UploadButton({ onFile, buttonRef }) {
  const { t } = useI18n();
  const inputRef = useRef(null);
  return (
    <div className="upload">
      <button
        ref={buttonRef}
        type="button"
        className="btn-main"
        aria-describedby="upload-hint"
        onClick={() => inputRef.current?.click()}
      >
        {t('upload')}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        hidden
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          // Permite volver a elegir el mismo fichero.
          e.target.value = '';
        }}
      />
      <p id="upload-hint" className="upload-hint">{t('uploadHint')}</p>
    </div>
  );
}
