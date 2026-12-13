import { useCallback, useEffect, useRef, useState } from 'react';
import type { Route } from '../navigation';

const STUDY_MARK = { kelimeStudy: true };

/**
 * Ekran durumu. Çalışma ekranına girerken tarayıcı geçmişine bir kayıt eklenir;
 * böylece Android'in geri tuşu uygulamayı kapatmak yerine ana sayfaya döner
 * (oturum kaydedildiği için kaldığı yerden devam edilebilir).
 */
export function useRoute(initial: Route) {
  const [route, setRoute] = useState<Route>(initial);
  const routeRef = useRef(route);
  routeRef.current = route;
  const ignorePop = useRef(false);

  useEffect(() => {
    const onPop = () => {
      if (ignorePop.current) {
        ignorePop.current = false;
        return;
      }
      if (routeRef.current.name === 'study') setRoute({ name: 'home' });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: Route) => {
    const cur = routeRef.current;
    if (next.name === 'study' && cur.name !== 'study') {
      window.history.pushState(STUDY_MARK, '');
    } else if (cur.name === 'study' && next.name !== 'study') {
      const state = window.history.state as typeof STUDY_MARK | null;
      if (state?.kelimeStudy) {
        ignorePop.current = true;
        window.history.back();
      }
    }
    setRoute(next);
    window.scrollTo(0, 0);
  }, []);

  return [route, navigate] as const;
}
