import { useEffect } from 'react';

/** 2 dakika işlem yapılmazsa sayaç durur (PRD 7). */
export const IDLE_LIMIT_MS = 120_000;

/** Sayfa ön plandayken ve kullanıcı son 2 dakikada işlem yaptıysa her saniye onTick(1) çağırır. */
export function useActivityTimer(enabled: boolean, onTick: (secs: number) => void) {
  useEffect(() => {
    if (!enabled) return;
    let lastActivity = Date.now();
    const mark = () => {
      lastActivity = Date.now();
    };
    window.addEventListener('pointerdown', mark, { passive: true });
    window.addEventListener('keydown', mark, { passive: true });
    const id = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - lastActivity < IDLE_LIMIT_MS) onTick(1);
    }, 1000);
    return () => {
      clearInterval(id);
      window.removeEventListener('pointerdown', mark);
      window.removeEventListener('keydown', mark);
    };
  }, [enabled, onTick]);
}
