import { useEffect, useRef } from 'react';
import { strings } from '../i18n/strings';
import { detectPlatform } from './voices';

interface Props {
  reason: 'missing' | 'failed';
  onClose: () => void;
}

/** İngilizce ses yoksa ya da çalınamadıysa, telefona göre yükleme adımlarını gösteren alt sayfa. */
export function NoVoiceSheet({ reason, onClose }: Props) {
  const t = strings.speech;
  const platform = detectPlatform(navigator.userAgent, navigator.maxTouchPoints);
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => dialogRef.current?.focus({ preventScroll: true }), []);

  const ios = (
    <section className="stk" key="ios">
      <h2>{t.iosTitle}</h2>
      <ol>{t.iosSteps.map((s) => <li key={s}>{s}</li>)}</ol>
    </section>
  );
  const android = (
    <section className="stk" key="android">
      <h2>{t.androidTitle}</h2>
      <ol>{t.androidSteps.map((s) => <li key={s}>{s}</li>)}</ol>
    </section>
  );

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="no-voice-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <h1 id="no-voice-title" style={{ fontSize: 24 }}>{t.missingTitle}</h1>
        <p>{reason === 'missing' ? t.missingBody : t.failedBody}</p>
        <p className="q">{t.howTo}</p>
        {platform === 'android' ? [android, ios] : [ios, android]}
        <p className="mut small">{t.pathNote}</p>
        <div className="bar sheet-foot">
          <button type="button" className="btn pri" onClick={onClose}>
            {strings.common.close}
          </button>
        </div>
      </div>
    </div>
  );
}
