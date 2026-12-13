import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Word } from '../../data/types';
import { strings } from '../../i18n/strings';
import { SpeakButton } from '../../speech/SpeakButton';
import { isSpeechUnlocked, useSpeech } from '../../speech/SpeechProvider';

export const TYPE_FORM_ID = 'typeForm';

interface Props {
  kind: 'type' | 'listen';
  word: Word;
  answered: boolean;
  onSubmit: (text: string) => void;
}

/** Türkçe anlamdan yazma ya da dinleyip yazma. "Check" butonu alt çubuktadır. */
export function TypeExercise({ kind, word, answered, onSubmit }: Props) {
  const t = strings.study;
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { speak } = useSpeech();

  useEffect(() => {
    if (!answered) inputRef.current?.focus({ preventScroll: true });
  }, [answered]);

  // Ses motoru bir dokunuşla açıldıysa kelime otomatik okunur; açılmadıysa büyük butona dokunulur.
  useEffect(() => {
    if (kind === 'listen' && isSpeechUnlocked()) void speak(word.word);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, word.id]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!answered && text.trim()) onSubmit(text);
  };

  return (
    <>
      {kind === 'type' ? (
        <div className={answered ? 'study compact' : 'study'}>
          <p className="q">{t.askType}</p>
          <p className="prompt tr">{word.tr}</p>
          <p className="mut small">{word.pos}</p>
        </div>
      ) : (
        <div className={answered ? 'study compact' : 'study'}>
          <p className="q">{t.askListen}</p>
          <SpeakButton text={word.word} size="big" label={t.tapToListen} />
          <p className="mut small" style={{ textAlign: 'center' }}>
            {t.tapToListenAgain}
          </p>
        </div>
      )}
      <form id={TYPE_FORM_ID} onSubmit={submit}>
        <input
          ref={inputRef}
          type="text"
          aria-label={t.answerLabel}
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder={t.typeHere}
          disabled={answered}
          enterKeyHint="done"
        />
      </form>
    </>
  );
}
