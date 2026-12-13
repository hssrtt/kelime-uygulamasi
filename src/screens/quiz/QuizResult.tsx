import { useState } from 'react';
import { Example } from '../../components/Example';
import { Screen } from '../../components/Screen';
import { getWord } from '../../data/words';
import type { QuizLevel } from '../../db/schema';
import { isRight, scoreQuiz, type QuizAnswer } from '../../domain/quiz';
import { strings } from '../../i18n/strings';
import { SpeakButton } from '../../speech/SpeakButton';
import { useApp } from '../../state/AppProvider';

export interface QuizOutcome {
  level: QuizLevel;
  retry: boolean;
  answers: QuizAnswer[];
  secs: number;
}

interface Props {
  result: QuizOutcome;
  onRetry: (wrongIds: string[]) => void;
  onFinish: () => void;
}

export function QuizResult({ result, onRetry, onFinish }: Props) {
  const t = strings.quiz;
  const { data, addToStudyList } = useApp();
  const [added, setAdded] = useState(false);
  const { count, correct, score } = scoreQuiz(result.answers);
  const wrong = result.answers.filter((a) => !isRight(a));
  const wrongIds = [...new Set(wrong.map((a) => a.wordId))];

  return (
    <Screen
      footer={
        <div className="bar" style={{ flexWrap: 'wrap' }}>
          {wrong.length > 0 && (
            <>
              <button className="btn" onClick={() => onRetry(wrongIds)}>
                {t.retry}
              </button>
              <button
                className="btn"
                disabled={added}
                onClick={() => {
                  addToStudyList(wrongIds);
                  setAdded(true);
                }}
              >
                {added ? t.added : t.addToList}
              </button>
            </>
          )}
          <button className="btn pri" style={{ flexBasis: '100%' }} onClick={onFinish}>
            {t.done}
          </button>
        </div>
      }
    >
      <div className="stk" style={{ marginTop: '3vh' }}>
        <p className="mut">{t.resultLabel(result.retry, strings.levelName(result.level))}</p>
        <h1>
          %{score} · {t.resultMsg(score)}
        </h1>
      </div>
      <div className="grid2">
        <div className="card">
          <div className="num">
            {correct}/{count}
          </div>
          <span className="mut">{t.correct}</span>
        </div>
        <div className="card">
          <div className="num">{strings.format.minutes(result.secs)}</div>
          <span className="mut">{t.time}</span>
        </div>
      </div>
      {wrong.length ? (
        <>
          <h2 style={{ marginTop: 6 }}>{t.wrongTitle(wrong.length)}</h2>
          {wrong.map((a, i) => {
            const w = getWord(a.wordId)!;
            const chosen = a.choice ? getWord(a.choice) : undefined;
            return (
              <div className="card stk" key={`${a.wordId}-${i}`}>
                <div className="hd">
                  <div>
                    <div className="w2">{w.word}</div>
                    <div className="ipa">
                      {w.pos} · {w.ipa} · {w.level}
                    </div>
                  </div>
                  <SpeakButton text={w.word} />
                </div>
                <p className="tr" style={{ fontSize: 19 }}>
                  {w.tr}
                </p>
                <p className="small danger">✗ {t.yourAnswer(chosen ? chosen.tr : t.dontKnowTr)}</p>
                <p>{w.definition}</p>
                <Example word={w} />
                <p className="tr mut">{w.example_tr}</p>
              </div>
            );
          })}
        </>
      ) : (
        <div className="card">
          <h2>{t.perfect(data.profile.name)}</h2>
        </div>
      )}
    </Screen>
  );
}
