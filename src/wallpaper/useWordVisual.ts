import { useCallback, useEffect, useRef, useState } from 'react';
import type { Word } from '../data/types';
import type { AppDatabase } from '../db/db';
import type { VisualMode, WordVisual } from '../db/schema';
import { emptyVisual, findPhoto, loadVisual, saveVisual } from '../images/wordVisuals';
import { noticeFor, type NoticeKey } from './content';

export interface VisualState {
  visual: WordVisual | null;
  busy: 'loading' | 'searching' | null;
  notice: NoticeKey | null;
}

/**
 * Bir kelimenin duvar kağıdı görselini yönetir: kayıttan okur, gerekirse fotoğraf arar,
 * seçimi cihazda saklar. Kelime değişince eski istekten gelen sonuç yok sayılır.
 */
export function useWordVisual(db: AppDatabase | null, word: Word | null) {
  const [state, setState] = useState<VisualState>({ visual: null, busy: 'loading', notice: null });
  const token = useRef(0);
  const visualRef = useRef<WordVisual | null>(null);
  visualRef.current = state.visual;

  const store = useCallback(
    (v: WordVisual) => {
      if (db) saveVisual(db, v).catch((e: unknown) => console.error('Görsel kaydedilemedi', e));
    },
    [db],
  );

  const search = useCallback(
    async (w: Word, v: WordVisual, my: number) => {
      setState({ visual: v, busy: 'searching', notice: null });
      const res = await findPhoto(w, v.cursor, v.photo?.id ?? null);
      if (my !== token.current) return;
      if (res.ok) {
        const next: WordVisual = { ...v, photo: res.found.photo, cursor: res.found.next, savedAt: Date.now() };
        store(next);
        setState({ visual: next, busy: null, notice: null });
      } else {
        setState({ visual: v, busy: null, notice: noticeFor(res.error) });
      }
    },
    [store],
  );

  useEffect(() => {
    const my = ++token.current;
    if (!word) return;
    setState({ visual: null, busy: 'loading', notice: null });
    void (async () => {
      const stored = db ? await loadVisual(db, word.id).catch(() => null) : null;
      if (my !== token.current) return;
      const v = stored ?? emptyVisual(word);
      if (v.mode === 'photo' && !v.photo) await search(word, v, my);
      else setState({ visual: v, busy: null, notice: null });
    })();
  }, [db, word, search]);

  const setMode = useCallback(
    (mode: VisualMode) => {
      const cur = visualRef.current;
      if (!word || !cur || cur.mode === mode) return;
      const v: WordVisual = { ...cur, mode, savedAt: Date.now() };
      store(v);
      const my = ++token.current;
      if (mode === 'photo' && !v.photo) void search(word, v, my);
      else setState({ visual: v, busy: null, notice: null });
    },
    [word, store, search],
  );

  /** "Başka görsel": aramada kalınan yerden devam eder, ekrandaki fotoğrafı atlar. */
  const another = useCallback(() => {
    const cur = visualRef.current;
    if (!word || !cur) return;
    void search(word, { ...cur, mode: 'photo' }, ++token.current);
  }, [word, search]);

  return { ...state, setMode, another };
}
