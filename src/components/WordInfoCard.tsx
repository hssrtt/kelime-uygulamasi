import type { Word } from '../data/types';
import { strings } from '../i18n/strings';
import { SpeakButton } from '../speech/SpeakButton';
import { Example } from './Example';

interface Props {
  word: Word;
  /** Türkçe anlam ve örnek çevirisi gösterilsin mi (alıştırmalarda yalnızca yanlıştan sonra). */
  showTurkish: boolean;
}

/** Kelimenin tüm bilgileri: yazım, telaffuz, anlam, tanım, örnek cümle. */
export function WordInfoCard({ word, showTurkish }: Props) {
  return (
    <div className="card stk in">
      <div className="hd">
        <div>
          <div className="w2">{word.word}</div>
          <div className="ipa">
            {word.pos} · {word.ipa}
          </div>
        </div>
        <SpeakButton text={word.word} />
      </div>
      {showTurkish && <p className="tr">{word.tr}</p>}
      <p>{word.definition}</p>
      <div className="hd" style={{ alignItems: 'center' }}>
        <Example word={word} />
        <SpeakButton text={word.example} label={strings.speech.playExample} size="sm" />
      </div>
      {showTurkish && <p className="tr mut">{word.example_tr}</p>}
    </div>
  );
}
