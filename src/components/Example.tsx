import type { Word } from '../data/types';
import { splitExample } from '../domain/exercises';

/** Örnek cümle; kelime vurgulanır ya da (boşluk doldurmada) gizlenir. */
export function Example({ word, blank = false, className }: { word: Word; blank?: boolean; className?: string }) {
  const { before, match, after } = splitExample(word);
  return (
    <p className={className ?? 'ex'}>
      {before}
      {blank ? (
        <span className="gap" aria-label="blank">
          _____
        </span>
      ) : (
        <b>{match}</b>
      )}
      {after}
    </p>
  );
}
