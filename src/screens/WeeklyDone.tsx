import { Screen } from '../components/Screen';
import { getWord } from '../data/words';
import { lastDays, sumLog } from '../domain/stats';
import { addDays } from '../domain/time';
import { strings } from '../i18n/strings';
import { SpeakButton } from '../speech/SpeakButton';
import { useApp } from '../state/AppProvider';
import type { SessionSummary } from './SessionDone';

/** Haftalık özet: başarı, bu hafta / geçen hafta süresi, zorlanılan kelimeler, yedek hatırlatması. */
export function WeeklyDone({ summary, onHome, onBackup }: { summary: SessionSummary; onHome: () => void; onBackup: () => void }) {
  const t = strings.weekly;
  const { data } = useApp();
  const now = Date.now();
  const pct = summary.answered ? Math.round((summary.correct / summary.answered) * 100) : 0;
  const thisWeek = sumLog(data.log, lastDays(now, 7)).secs;
  const lastWeek = sumLog(data.log, lastDays(addDays(now, -7), 7)).secs;
  const wrong = summary.wrongIds.map((id) => getWord(id)).filter((w) => w !== undefined);

  return (
    <Screen
      footer={
        <div className="bar">
          <button className="btn pri" onClick={onHome}>
            {strings.done.home}
          </button>
        </div>
      }
    >
      <div className="stk" style={{ marginTop: '4vh' }}>
        <p className="mut">{t.label}</p>
        <h1>{t.title(pct, data.profile.name)}</h1>
      </div>
      <div className="grid2">
        <div className="card">
          <div className="num">{strings.format.minutes(thisWeek)}</div>
          <span className="mut">{t.thisWeek}</span>
        </div>
        <div className="card">
          <div className="num">{strings.format.minutes(lastWeek)}</div>
          <span className="mut">{t.lastWeek}</span>
        </div>
      </div>
      {wrong.length ? (
        <div className="card stk">
          <h2>{t.focus}</h2>
          {wrong.map((w) => (
            <div className="hd" key={w.id} style={{ alignItems: 'center' }}>
              <span>
                <b>{w.word}</b> · <span className="mut tr">{w.tr}</span>
              </span>
              <SpeakButton text={w.word} size="sm" />
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <h2>{t.perfect}</h2>
        </div>
      )}
      <div className="card note stk">
        <p>
          <b>{t.backupTitle}</b> {t.backupBody}
        </p>
        <button className="btn" style={{ flex: 'none' }} onClick={onBackup}>
          {t.backupGo}
        </button>
      </div>
    </Screen>
  );
}
