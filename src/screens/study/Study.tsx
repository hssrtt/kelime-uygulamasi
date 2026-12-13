import { useMemo, useRef, useState } from 'react';
import { Screen } from '../../components/Screen';
import { ProgressBar } from '../../components/ProgressBar';
import type { Word } from '../../data/types';
import { WORDS, getWord } from '../../data/words';
import { checkTyped } from '../../domain/answer';
import { buildOptions, pickExercise, pickWeeklyExercise, type ExerciseType } from '../../domain/exercises';
import type { Outcome } from '../../domain/grading';
import { advanceSession } from '../../domain/session';
import type { SavedSession } from '../../db/schema';
import { strings } from '../../i18n/strings';
import { useSpeech } from '../../speech/SpeechProvider';
import { useApp } from '../../state/AppProvider';
import { getLog } from '../../state/logic';
import type { SessionSummary } from '../SessionDone';
import { AnswerFeedback } from './AnswerFeedback';
import { ChoiceExercise } from './ChoiceExercise';
import { IntroCard } from './IntroCard';
import { TYPE_FORM_ID, TypeExercise } from './TypeExercise';

interface Step {
  key: string;
  word: Word;
  type: Exclude<ExerciseType, 'intro'>;
  /** Yeni kelimede önce tanıtım kartı gösterilir. */
  intro: boolean;
  options: Word[];
}

function buildStep(session: SavedSession, cards: ReturnType<typeof useApp>['data']['cards'], canListen: boolean): Step | null {
  const id = session.queue[0];
  const word = id ? getWord(id) : undefined;
  if (!word) return null;
  const card = cards[word.id];
  const weekly = session.kind === 'weekly';
  const type = (weekly ? pickWeeklyExercise(canListen) : pickExercise(card, canListen)) as Step['type'];
  const options =
    type === 'mc' ? buildOptions(word, WORDS, 'tr') : type === 'def' || type === 'fill' ? buildOptions(word, WORDS, 'word') : [];
  return { key: `${session.answered}:${word.id}`, word, type, intro: !weekly && (!card || !card.reps), options };
}

interface Props {
  initial: SavedSession;
  onExit: () => void;
  onFinish: (summary: SessionSummary) => void;
}

export function Study({ initial, onExit, onFinish }: Props) {
  const t = strings.study;
  const { data, recordStudyAnswer, completeDailySession, recordWeeklyAnswer, completeWeeklySession } = useApp();
  const weekly = initial.kind === 'weekly';
  const { canListen } = useSpeech();
  const [session, setSession] = useState(initial);
  const [introDone, setIntroDone] = useState(false);
  const [result, setResult] = useState<{ outcome: Outcome; choice: string | null } | null>(null);
  const [pendingNext, setPendingNext] = useState<SavedSession | null>(null);
  const startSecs = useRef(getLog(data, Date.now()).secs);

  // Adım yalnızca kuyruk ilerleyince yeniden kurulur (seçenekler cevap sırasında karışmasın).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const step = useMemo(() => buildStep(session, data.cards, canListen), [session.answered, session.queue[0]]);

  const answer = (outcome: Outcome, choice: string | null = null) => {
    if (!step || result) return;
    const correct = outcome !== 'wrong';
    // Haftalık değerlendirmede yanlış kelime yeniden sıraya girmez; listede gösterilir.
    const q = weekly
      ? { ...advanceSession(session, true), correct: session.correct + (correct ? 1 : 0) }
      : advanceSession(session, correct);
    const next: SavedSession = {
      ...session,
      ...q,
      wrongIds: correct ? session.wrongIds : [...session.wrongIds, step.word.id],
    };
    const saved = next.queue.length ? next : null;
    if (weekly) recordWeeklyAnswer({ wordId: step.word.id, correct, session: saved });
    else recordStudyAnswer({ wordId: step.word.id, outcome, session: saved });
    setResult({ outcome, choice });
    setPendingNext(next);
  };

  const goNext = () => {
    const next = pendingNext;
    if (!next) return;
    setResult(null);
    setPendingNext(null);
    setIntroDone(false);
    if (next.queue.length === 0) {
      if (weekly) completeWeeklySession(next.answered ? Math.round((next.correct / next.answered) * 100) : 0);
      else completeDailySession();
      onFinish({
        kind: next.kind,
        wrongIds: [...new Set(next.wrongIds)],
        cards: next.total,
        answered: next.answered,
        correct: next.correct,
        secs: Math.max(0, getLog(data, Date.now()).secs - startSecs.current),
      });
      return;
    }
    setSession(next);
  };

  if (!step) {
    // Kuyrukta artık var olmayan bir kelime varsa (ör. liste güncellendi) atla.
    return null;
  }

  const showIntro = step.intro && !introDone && !result;
  let body;
  let footer;
  if (showIntro) {
    body = <IntroCard word={step.word} />;
    footer = (
      <button className="btn pri" onClick={() => setIntroDone(true)}>
        {t.gotIt}
      </button>
    );
  } else if (step.type === 'type' || step.type === 'listen') {
    body = (
      <TypeExercise
        key={step.key}
        kind={step.type}
        word={step.word}
        answered={result !== null}
        onSubmit={(text) => answer(checkTyped(text, step.word.word))}
      />
    );
    footer = result ? null : (
      <button className="btn pri" type="submit" form={TYPE_FORM_ID}>
        {t.check}
      </button>
    );
  } else {
    body = (
      <ChoiceExercise
        key={step.key}
        kind={step.type}
        word={step.word}
        options={step.options}
        choice={result?.choice ?? null}
        onChoose={(id) => answer(id === step.word.id ? 'correct' : 'wrong', id)}
      />
    );
  }
  if (result) {
    footer = (
      <button className="btn pri" onClick={goNext} autoFocus>
        {t.next}
      </button>
    );
  }

  return (
    <Screen footer={footer ? <div className="bar">{footer}</div> : null}>
      <div className="top">
        <button className="link" onClick={onExit}>
          {t.exit}
        </button>
        <ProgressBar value={session.done} max={session.total} />
        <span className="mut small">
          {session.done}/{session.total}
        </span>
      </div>
      {body}
      {result && <AnswerFeedback word={step.word} outcome={result.outcome} />}
    </Screen>
  );
}
