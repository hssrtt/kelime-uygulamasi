import { useEffect, useRef } from 'react';
import { strings } from '../i18n/strings';
import { detectPlatform } from '../speech/voices';

function Steps({ title, steps }: { title: string; steps: readonly string[] }) {
  return (
    <>
      <p className="q">{title}</p>
      <ol>
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </>
  );
}

/**
 * Görseli kilit ekranına koyma rehberi. Web uygulaması duvar kağıdını kendisi değiştiremez;
 * iPhone'da Kestirmeler, Android'de galeri üzerinden yapılır. Kullanıcının telefonu önce gösterilir.
 */
export function WallpaperGuideSheet({ onClose }: { onClose: () => void }) {
  const t = strings.wallpaperGuide;
  const platform = detectPlatform(navigator.userAgent, navigator.maxTouchPoints);
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => dialogRef.current?.focus({ preventScroll: true }), []);

  const ios = (
    <section className="stk" key="ios">
      <h2>{t.iosTitle}</h2>
      <Steps title={t.iosAlbumTitle} steps={t.iosAlbumSteps} />
      <Steps title={t.iosShortcutTitle} steps={t.iosShortcutSteps} />
      <Steps title={t.iosUseTitle} steps={t.iosUseSteps} />
      <Steps title={t.iosAutoTitle} steps={t.iosAutoSteps} />
    </section>
  );
  const android = (
    <section className="stk" key="android">
      <h2>{t.androidTitle}</h2>
      <ol>
        {t.androidSteps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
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
        aria-labelledby="wp-guide-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <h1 id="wp-guide-title" style={{ fontSize: 24 }}>
          {t.title}
        </h1>
        <p>{t.why}</p>
        {platform === 'android' ? [android, ios] : [ios, android]}
        <p className="mut small">{t.note}</p>
        <div className="bar sheet-foot">
          <button type="button" className="btn pri" onClick={onClose}>
            {strings.common.close}
          </button>
        </div>
      </div>
    </div>
  );
}
