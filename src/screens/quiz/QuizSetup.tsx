import { BottomNav } from '../../components/BottomNav';
import { ProgressBar } from '../../components/ProgressBar';
import { Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { LEVELS } from '../../data/types';
import { WORDS, wordsByLevel } from '../../data/words';
import type { Profile, QuizLevel } from '../../db/schema';
import { strings } from '../../i18n/strings';
import type { TabId } from '../../navigation';
import { useApp } from '../../state/AppProvider';

export const quizPool = (level: QuizLevel) => (level === 'mix' ? WORDS : wordsByLevel(level));

export function QuizSetup({ onTab, onStart }: { onTab: (tab: TabId) => void; onStart: (level: QuizLevel, count: number) => void }) {
  const t = strings.quiz;
  const { data, updateProfile } = useApp();
  const level: QuizLevel = data.profile.quizLevel ?? data.profile.level;
  const pool = quizPool(level);
  const n = Math.min(data.profile.quizCount, pool.length);
  const recent = data.tests.slice(-5).reverse();

  return (
    <Screen
      footer={
        <>
          <div className="bar">
            <button className="btn pri" onClick={() => onStart(level, n)}>
              {t.start(n)}
            </button>
          </div>
          <BottomNav active="quiz" onSelect={onTab} />
        </>
      }
    >
      <h1>{strings.screens.quiz.title}</h1>
      <p className="mut">{t.lead}</p>
      <div className="card stk">
        <span className="f">{t.level}</span>
        <Segmented<QuizLevel>
          label={t.level}
          options={[...LEVELS, 'mix' as const].map((l) => ({ value: l, label: strings.levelName(l) }))}
          value={level}
          onChange={(quizLevel) => updateProfile({ quizLevel })}
        />
        <span className="f">{t.count}</span>
        <Segmented<Profile['quizCount']>
          label={t.count}
          options={([50, 75, 100] as const).map((k) => ({ value: k, label: String(k) }))}
          value={data.profile.quizCount}
          onChange={(quizCount) => updateProfile({ quizCount })}
        />
        <p className="small mut">
          {t.poolInfo(level === 'mix' ? t.allLevels : t.atLevel(level), pool.length, Math.max(1, Math.round((n * 7) / 60)))}
        </p>
      </div>
      {recent.length > 0 && (
        <div className="card stk">
          <h2>{t.recent}</h2>
          {recent.map((r, i) => (
            <div className="lrow" key={i} style={{ gridTemplateColumns: '4.6em minmax(0,1fr) auto' }}>
              <span>{strings.levelName(r.level)}</span>
              <ProgressBar value={r.score} max={100} label={r.level} />
              <span className="small">
                %{r.score} · {new Date(r.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
              </span>
            </div>
          ))}
        </div>
      )}
    </Screen>
  );
}
