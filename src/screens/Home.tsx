import { BottomNav } from '../components/BottomNav';
import { ProgressBar } from '../components/ProgressBar';
import { Screen } from '../components/Screen';
import { LEVELS } from '../data/types';
import { TOPICS, WORDS, wordsByLevel } from '../data/words';
import { estimateMinutes, planToday } from '../domain/scheduler';
import { currentStreak } from '../domain/streak';
import { addDays, dayKey } from '../domain/time';
import { isWeeklyDue } from '../domain/weekly';
import { strings } from '../i18n/strings';
import type { TabId } from '../navigation';
import { InstallHint } from '../pwa/InstallHint';
import { useApp } from '../state/AppProvider';
import { countLearned, getLog, resumableSession } from '../state/logic';

interface Props {
  onStart: () => void;
  onResume: () => void;
  onWeekly: () => void;
  onUnknown: () => void;
  onWallpaper: () => void;
  onTab: (tab: TabId) => void;
}

export function Home({ onStart, onResume, onWeekly, onUnknown, onWallpaper, onTab }: Props) {
  const t = strings.home;
  const { data, canStore } = useApp();
  const now = Date.now();
  const resume = resumableSession(data, now);
  const plan = planToday({
    words: WORDS,
    cards: data.cards,
    now,
    newPerDay: data.profile.newPerDay,
    newStartedToday: getLog(data, now).newStarted,
    level: data.profile.level,
  });
  const total = plan.due.length + plan.fresh.length;
  const unknownCount = Object.keys(data.unknown).length;
  const weeklyDue = isWeeklyDue({
    cards: data.cards,
    activeDays: Object.keys(data.log).filter((k) => (data.log[k]?.answers ?? 0) > 0),
    lastWeeklyAt: data.weekly.at(-1)?.t ?? null,
    now,
    sixDaysAgoKey: dayKey(addDays(now, -6)),
  });

  const action = resume ? (
    <button className="btn pri" onClick={onResume}>
      {t.resume(resume.queue.length)}
    </button>
  ) : total > 0 ? (
    <button className="btn pri" onClick={onStart}>
      {t.start(total)}
    </button>
  ) : null;

  return (
    <Screen
      footer={
        <>
          {action && <div className="bar">{action}</div>}
          <BottomNav active="home" onSelect={onTab} />
        </>
      }
    >
      <div>
        <p className="mut">{t.greeting(new Date(now).getHours())}</p>
        <h1>{data.profile.name}</h1>
      </div>

      <div className="card hero">
        <div className="heroin">
          <p className="q">{t.today}</p>
          {total > 0 || resume ? (
            <>
              <div className="split">
                <div>
                  <div className="num">{plan.due.length}</div>
                  <span className="mut">{t.reviews}</span>
                </div>
                <div>
                  <div className="num">{plan.fresh.length}</div>
                  <span className="mut">{t.newWords}</span>
                </div>
              </div>
              <p className="mut small" style={{ marginTop: 10 }}>
                {t.estimate(estimateMinutes(plan))}
              </p>
            </>
          ) : (
            <>
              <h2 style={{ marginTop: 8 }}>{t.allDone}</h2>
              <p className="mut small" style={{ marginTop: 6 }}>
                {t.allDoneHint}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <div className="num">{currentStreak(data.streak, now)}</div>
          <span className="mut">{t.streak}</span>
        </div>
        <div className="card">
          <div className="num">
            {countLearned(WORDS, data)}
            <span className="mut" style={{ fontSize: 18 }}>
              /{WORDS.length}
            </span>
          </div>
          <span className="mut">{t.learned}</span>
        </div>
      </div>

      <div className="card stk">
        <h2>{t.levelProgress}</h2>
        {LEVELS.map((l) => {
          const ws = wordsByLevel(l);
          const n = countLearned(ws, data);
          return (
            <div className="lrow" key={l}>
              <span>{l}</span>
              <ProgressBar value={n} max={ws.length} label={l} />
              <span>
                {n}/{ws.length}
              </span>
            </div>
          );
        })}
      </div>

      <div className="bar" style={{ padding: 0 }}>
        {unknownCount > 0 && (
          <button className="btn" onClick={onUnknown}>
            {t.unknown(unknownCount)}
          </button>
        )}
        <button className="btn" onClick={onWallpaper}>
          {t.wallpaper}
        </button>
      </div>

      {weeklyDue && !resume && (
        <div className="card note stk">
          <h2>{strings.weekly.homeTitle}</h2>
          <p className="small">{strings.weekly.homeBody}</p>
          <button className="btn pri" style={{ flex: 'none' }} onClick={onWeekly}>
            {strings.weekly.homeStart}
          </button>
        </div>
      )}

      {!canStore && <div className="card note small">{strings.storageWarning}</div>}

      <InstallHint />

      <div className="card stk">
        <h2>{t.quizTitle}</h2>
        <p className="small mut">{t.quizBody}</p>
        <button className="btn" style={{ flex: 'none' }} onClick={() => onTab('quiz')}>
          {t.quizGo}
        </button>
      </div>
      <p className="mut small">{t.footer(TOPICS.length, WORDS.length)}</p>
    </Screen>
  );
}
