import { useState } from 'react';
import { ProgressBar } from '../components/ProgressBar';
import { Screen } from '../components/Screen';
import { LEVELS, type Level } from '../data/types';
import { WORDS, getWord } from '../data/words';
import { PLACEMENT_PER_LEVEL, placementQuestions, placementResult, placementScores } from '../domain/quiz';
import { strings } from '../i18n/strings';
import { useApp } from '../state/AppProvider';
import { QuizQuestions } from './quiz/QuizQuestions';

/** İsteğe bağlı seviye testi (Ayarlar). Yeni kullanıcı testsiz B1'den başlar. */
export function Placement({ onClose }: { onClose: () => void }) {
  const t = strings.placement;
  const { data, updateProfile } = useApp();
  const [phase, setPhase] = useState<'intro' | 'run' | 'result'>('intro');
  const [questions] = useState(() => placementQuestions(WORDS));
  const [scores, setScores] = useState<Record<Level, number> | null>(null);
  const [level, setLevel] = useState<Level>(data.profile.level);

  if (phase === 'run') {
    return (
      <QuizQuestions
        questions={questions}
        confirmQuit={false}
        onCancel={onClose}
        onEnd={(answers) => {
          const s = placementScores(answers, (id) => getWord(id)?.level);
          setScores(s);
          setLevel(placementResult(s));
          setPhase('result');
        }}
      />
    );
  }

  if (phase === 'result' && scores) {
    return (
      <Screen
        footer={
          <div className="bar">
            <button
              className="btn pri"
              onClick={() => {
                updateProfile({ level });
                onClose();
              }}
            >
              {t.save}
            </button>
          </div>
        }
      >
        <div className="stk" style={{ marginTop: '6vh' }}>
          <h1>{t.result(placementResult(scores))}</h1>
          <p className="mut">{t.resultBody}</p>
        </div>
        <div className="card stk">
          {LEVELS.map((l) => (
            <div className="lrow" key={l}>
              <span>{l}</span>
              <ProgressBar value={scores[l]} max={PLACEMENT_PER_LEVEL} label={l} />
              <span>
                {scores[l]}/{PLACEMENT_PER_LEVEL}
              </span>
            </div>
          ))}
        </div>
        <label className="f">
          {t.levelLabel}
          <select value={level} onChange={(e) => setLevel(e.target.value as Level)}>
            {LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <div className="bar" style={{ flexDirection: 'column' }}>
          <button className="btn pri" onClick={() => setPhase('run')}>
            {t.start}
          </button>
          <button className="link" onClick={onClose}>
            {t.cancel}
          </button>
        </div>
      }
    >
      <div className="stk" style={{ marginTop: '8vh' }}>
        <h1>{t.title}</h1>
        <p>{t.lead}</p>
      </div>
    </Screen>
  );
}
