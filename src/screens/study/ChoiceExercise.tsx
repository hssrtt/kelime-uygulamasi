import { Example } from '../../components/Example';
import type { Word } from '../../data/types';
import { strings } from '../../i18n/strings';
import { SpeakButton } from '../../speech/SpeakButton';

export type ChoiceKind = 'mc' | 'def' | 'fill';

/** "I don't know" seçimini temsil eden kimlik (yanlış sayılır, tahmin yapılmaz). */
export const DONT_KNOW = '__dont_know__';

interface Props {
  kind: ChoiceKind;
  word: Word;
  options: Word[];
  /** Seçilen seçeneğin kimliği; null = henüz cevaplanmadı. */
  choice: string | null;
  onChoose: (id: string) => void;
}

/** Çoktan seçmeli (kelime → Türkçe), tanımdan kelime ve boşluk doldurma. */
export function ChoiceExercise({ kind, word, options, choice, onChoose }: Props) {
  const t = strings.study;
  const answered = choice !== null;
  const turkishOptions = kind === 'mc';

  let prompt;
  if (kind === 'mc') {
    prompt = (
      <>
        <p className="q">{t.askMeaning}</p>
        <div className="hd">
          <div>
            <div className="word">{word.word}</div>
            <p className="ipa">
              {word.pos} · {word.ipa}
            </p>
          </div>
          <SpeakButton text={word.word} />
        </div>
      </>
    );
  } else if (kind === 'def') {
    prompt = (
      <>
        <p className="q">{t.askDefinition}</p>
        <p className="prompt">{word.definition}</p>
        <p className="mut small">{word.pos}</p>
      </>
    );
  } else {
    prompt = (
      <>
        <p className="q">{t.askFill}</p>
        <Example word={word} blank={!answered} className="prompt ex" />
      </>
    );
  }

  return (
    <>
      <div className={answered ? 'study compact' : 'study'}>{prompt}</div>
      <div className="opts">
        {options.map((o) => {
          let cls = 'opt';
          if (turkishOptions) cls += ' tr';
          if (answered && o.id === word.id) cls += ' ok';
          else if (answered && o.id === choice) cls += ' no';
          const mark = answered && o.id === word.id ? '✓ ' : answered && o.id === choice ? '✗ ' : '';
          return (
            <button key={o.id} type="button" className={cls} disabled={answered} onClick={() => onChoose(o.id)}>
              {mark}
              {turkishOptions ? o.tr : o.word}
            </button>
          );
        })}
        <button
          type="button"
          className={`opt${answered && choice === DONT_KNOW ? ' no' : ''}`}
          disabled={answered}
          onClick={() => onChoose(DONT_KNOW)}
        >
          {t.dontKnow}
        </button>
      </div>
    </>
  );
}
