import { Example } from '../../components/Example';
import type { Word } from '../../data/types';
import { getTopic } from '../../data/words';
import { strings } from '../../i18n/strings';
import { SpeakButton } from '../../speech/SpeakButton';

/** Yeni kelimenin puansız tanıtım kartı; ardından çoktan seçmeli soru gelir. */
export function IntroCard({ word }: { word: Word }) {
  const t = strings.study;
  return (
    <div className="card study">
      <div className="hd">
        <span className="tag">
          {word.level} · {getTopic(word.topic)?.tr ?? word.topic}
        </span>
        <SpeakButton text={word.word} />
      </div>
      <p className="q">{t.newWord}</p>
      <div className="word">{word.word}</div>
      <p className="ipa">
        {word.pos} · {word.ipa}
      </p>
      <p className="tr" style={{ fontSize: 20 }}>
        {word.tr}
      </p>
      <p>{word.definition}</p>
      <div className="hd" style={{ alignItems: 'center' }}>
        <Example word={word} />
        <SpeakButton text={word.example} label={strings.speech.playExample} size="sm" />
      </div>
      <p className="tr mut">{word.example_tr}</p>
    </div>
  );
}
