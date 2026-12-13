import { useEffect, useRef } from 'react';
import { WordInfoCard } from '../../components/WordInfoCard';
import type { Word } from '../../data/types';
import type { Outcome } from '../../domain/grading';
import { strings } from '../../i18n/strings';

/** Cevaptan sonra: doğru/yanlış mesajı (ikonla) ve kelime kartı. Türkçe ipucu yalnızca yanlışta. */
export function AnswerFeedback({ word, outcome }: { word: Word; outcome: Outcome }) {
  const t = strings.study;
  const ok = outcome !== 'wrong';
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    ref.current?.scrollIntoView?.({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }, []);
  return (
    <>
      <p ref={ref} className={`fb ${ok ? 'ok' : 'no'}`} role="status" style={{ scrollMarginTop: 12 }}>
        {ok ? '✓ ' : '✗ '}
        {outcome === 'correct' ? t.correct : outcome === 'almost' ? t.almost(word.word) : t.wrong(word.word)}
      </p>
      <WordInfoCard word={word} showTurkish={!ok} />
    </>
  );
}
