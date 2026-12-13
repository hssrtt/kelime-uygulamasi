import { useEffect, useState } from 'react';
import { strings } from '../i18n/strings';
import { detectPlatform } from '../speech/voices';
import { useApp } from '../state/AppProvider';
import { canPromptInstall, isStandalone, onInstallPromptChange, promptInstall } from './installPrompt';

/** Ana sayfada "ana ekrana ekle" ipucu. Uygulama zaten yüklüyse ya da kapatıldıysa görünmez. */
export function InstallHint() {
  const t = strings.pwa;
  const { data, updateProfile } = useApp();
  const [canPrompt, setCanPrompt] = useState(canPromptInstall());
  useEffect(() => {
    const off = onInstallPromptChange(() => setCanPrompt(canPromptInstall()));
    return () => {
      off();
    };
  }, []);

  if (data.profile.installHintDismissed || isStandalone()) return null;
  const ios = detectPlatform(navigator.userAgent, navigator.maxTouchPoints) === 'ios';
  if (!ios && !canPrompt) return null;

  return (
    <div className="card note stk">
      <h2>{t.installTitle}</h2>
      <p className="small">{ios ? t.installIos : t.installAndroid}</p>
      <div className="bar" style={{ padding: 0 }}>
        <button className="btn" onClick={() => updateProfile({ installHintDismissed: true })}>
          {t.dismiss}
        </button>
        {!ios && (
          <button className="btn pri" onClick={() => void promptInstall()}>
            {t.installButton}
          </button>
        )}
      </div>
    </div>
  );
}
