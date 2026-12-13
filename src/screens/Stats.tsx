import { BottomNav } from '../components/BottomNav';
import { ProgressBar } from '../components/ProgressBar';
import { Screen } from '../components/Screen';
import { LEVELS } from '../data/types';
import { TOPICS, WORDS } from '../data/words';
import { lastDays, percent, progressBy, statusCounts, sumLog } from '../domain/stats';
import { currentStreak } from '../domain/streak';
import { strings } from '../i18n/strings';
import type { TabId } from '../navigation';
import { useApp } from '../state/AppProvider';

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div className="card">
      <div className="num">{value}</div>
      <span className="mut">{label}</span>
    </div>
  );
}

export function Stats({ onTab }: { onTab: (tab: TabId) => void }) {
  const t = strings.stats;
  const fmt = strings.format;
  const { data } = useApp();
  const now = Date.now();
  const week = lastDays(now, 7);
  const today = sumLog(data.log, week.slice(-1));
  const last7 = sumLog(data.log, week);
  const all = sumLog(data.log);
  const maxSecs = Math.max(60, ...week.map((d) => data.log[d]?.secs ?? 0));
  const counts = statusCounts(WORDS, data.cards);
  const byLevel = progressBy(WORDS, data.cards, (w) => w.level);
  const byTopic = progressBy(WORDS, data.cards, (w) => w.topic);
  const tests = data.tests;

  return (
    <Screen footer={<BottomNav active="stats" onSelect={onTab} />}>
      <h1>{strings.screens.stats.title}</h1>
      <div className="grid2">
        <Tile value={fmt.minutes(today.secs)} label={t.today} />
        <Tile value={fmt.minutes(last7.secs)} label={t.last7} />
        <Tile value={fmt.minutes(all.secs)} label={t.total} />
        <Tile value={String(currentStreak(data.streak, now))} label={t.streak} />
      </div>

      <div className="card">
        <h2>{t.dailyChart}</h2>
        <div className="cols">
          {week.map((d) => {
            const secs = data.log[d]?.secs ?? 0;
            const [y, m, day] = d.split('-').map(Number);
            const label = new Date(y!, m! - 1, day).toLocaleDateString('tr-TR', { weekday: 'short' });
            return (
              <div className="col" key={d}>
                <span>{Math.round(secs / 60)}</span>
                <i style={{ height: `${Math.round((secs / maxSecs) * 100)}%` }} />
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid2">
        <Tile value={fmt.percent(percent(last7.correct, last7.answers))} label={t.success7} />
        <Tile value={fmt.percent(percent(all.correct, all.answers))} label={t.successAll} />
      </div>

      {tests.length > 0 && (
        <div className="card stk">
          <h2>{t.tests}</h2>
          <p className="small">
            {t.testsSummary(
              tests.length,
              Math.round(tests.reduce((a, x) => a + x.score, 0) / tests.length),
              Math.max(...tests.map((x) => x.score)),
            )}
          </p>
          {[...LEVELS, 'mix' as const].map((l) => {
            const last = tests.filter((x) => x.level === l).at(-1);
            if (!last) return null;
            return (
              <div className="lrow" key={l} style={{ gridTemplateColumns: '4.6em minmax(0,1fr) auto' }}>
                <span>{strings.levelName(l)}</span>
                <ProgressBar value={last.score} max={100} label={l} />
                <span>{t.lastScore(last.score)}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="card stk">
        <h2>{t.status}</h2>
        <p className="small">{t.statusSummary(counts.learned, counts.learning, counts.new)}</p>
        <p className="q">{t.byLevel}</p>
        {LEVELS.map((l) => {
          const e = byLevel.get(l) ?? { learned: 0, total: 0 };
          return (
            <div className="lrow" key={l}>
              <span>{l}</span>
              <ProgressBar value={e.learned} max={e.total} label={l} />
              <span>
                {e.learned}/{e.total}
              </span>
            </div>
          );
        })}
        <p className="q">{t.byTopic}</p>
        {TOPICS.map((tp) => {
          const e = byTopic.get(tp.id) ?? { learned: 0, total: 0 };
          return (
            <div className="lrow" key={tp.id} style={{ gridTemplateColumns: '9.5em minmax(0,1fr) auto' }}>
              <span className="small">{tp.tr}</span>
              <ProgressBar value={e.learned} max={e.total} label={tp.tr} />
              <span>
                {e.learned}/{e.total}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mut small">{t.note}</p>
    </Screen>
  );
}
