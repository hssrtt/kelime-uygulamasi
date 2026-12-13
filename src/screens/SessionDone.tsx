import { Screen } from '../components/Screen';
import { WORDS } from '../data/words';
import { currentStreak } from '../domain/streak';
import { strings } from '../i18n/strings';
import { useApp } from '../state/AppProvider';
import { countLearned } from '../state/logic';

export interface SessionSummary {
  kind: 'daily' | 'weekly';
  wrongIds: string[];
  cards: number;
  answered: number;
  correct: number;
  secs: number;
}

export function SessionDone({ summary, onHome }: { summary: SessionSummary; onHome: () => void }) {
  const t = strings.done;
  const { data } = useApp();
  const pct = summary.answered ? Math.round((summary.correct / summary.answered) * 100) : 0;
  const tiles: [string, string][] = [
    [String(summary.cards), t.cards],
    [strings.format.percent(pct), t.accuracy],
    [strings.format.minutes(summary.secs), t.time],
    [String(countLearned(WORDS, data)), t.learned],
  ];
  return (
    <Screen
      footer={
        <div className="bar">
          <button className="btn pri" onClick={onHome}>
            {t.home}
          </button>
        </div>
      }
    >
      <div className="stk" style={{ marginTop: '8vh' }}>
        <p className="mut">{t.label}</p>
        <h1>{t.title(data.profile.name)}</h1>
        <p className="mut">{t.streak(currentStreak(data.streak, Date.now()))}</p>
      </div>
      <div className="grid2">
        {tiles.map(([n, label]) => (
          <div className="card" key={label}>
            <div className="num">{n}</div>
            <span className="mut">{label}</span>
          </div>
        ))}
      </div>
    </Screen>
  );
}
