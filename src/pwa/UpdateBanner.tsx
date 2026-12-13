import { useRegisterSW } from 'virtual:pwa-register/react';
import { strings } from '../i18n/strings';

/**
 * Service worker'ı kaydeder. Yeni sürüm indirildiğinde sayfayı kendiliğinden yenilemez;
 * kullanıcıya küçük bir bildirim gösterir (çalışma ortasında kesinti olmasın).
 */
export function UpdateBanner() {
  const t = strings.pwa;
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Uygulama uzun süre açık kalırsa saatte bir güncelleme kontrolü.
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000);
    },
  });

  if (!needRefresh) return null;
  return (
    <div className="update-banner" role="status">
      <span>{t.updateReady}</span>
      <button className="link" onClick={() => setNeedRefresh(false)}>
        {t.later}
      </button>
      <button className="btn pri" style={{ flex: 'none', minHeight: 44 }} onClick={() => void updateServiceWorker(true)}>
        {t.reload}
      </button>
    </div>
  );
}
