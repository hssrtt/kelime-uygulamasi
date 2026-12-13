import { useCallback, useEffect, useRef, useState } from 'react';
import { parentOf, type Route } from '../navigation';

const MARK = { kelimeDeep: true };
const isDeep = (r: Route) => parentOf(r) !== null;

/**
 * Ekran durumu. Derin bir ekrana (çalışma, test, seviye testi, bilinmeyen kelimeler)
 * girerken geçmişe bir kayıt eklenir; geri tuşu üst ekrana döndürür.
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
      const parent = parentOf(routeRef.current);
      if (parent) {
        routeRef.current = parent;
        setRoute(parent);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: Route) => {
    const cur = routeRef.current;
    if (isDeep(next) && !isDeep(cur)) {
      window.history.pushState(MARK, '');
    } else if (isDeep(cur) && !isDeep(next)) {
      const state = window.history.state as typeof MARK | null;
      if (state?.kelimeDeep) {
        ignorePop.current = true;
        window.history.back();
      }
    }
    routeRef.current = next;
    setRoute(next);
    window.scrollTo(0, 0);
  }, []);

  return [route, navigate] as const;
}
