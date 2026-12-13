import { useEffect } from 'react';

export type ThemePreference = 'auto' | 'light' | 'dark';

const darkQuery = '(prefers-color-scheme: dark)';

export function resolveTheme(pref: ThemePreference, systemDark: boolean): 'light' | 'dark' {
  if (pref === 'auto') return systemDark ? 'dark' : 'light';
  return pref;
}

/** Temayı <html data-mode> özniteliğine uygular; "auto" iken cihaz temasını izler. */
export function useTheme(pref: ThemePreference) {
  useEffect(() => {
    const mq = window.matchMedia(darkQuery);
    const apply = () => {
      document.documentElement.dataset.mode = resolveTheme(pref, mq.matches);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [pref]);
}
