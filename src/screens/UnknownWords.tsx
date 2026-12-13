import { ProgressBar } from '../components/ProgressBar';
import { Screen } from '../components/Screen';
import { getWord } from '../data/words';
import { CORRECT_STREAK_TO_LEAVE, rankUnknown } from '../domain/unknownWords';
import { strings } from '../i18n/strings';
import { SpeakButton } from '../speech/SpeakButton';
import { useApp } from '../state/AppProvider';

/** Bilinmeyen kelimeler listesi (duvar kağıdı özelliği de bu listeyi kullanacak). */
export function UnknownWords({ onBack, onWallpaper }: { onBack: () => void; onWallpaper: () => void }) {
  const t = strings.unknown;
  const { data } = useApp();
  const list = rankUnknown(Object.values(data.unknown)).flatMap((u) => {
    const w = getWord(u.wordId);
    return w ? [{ u, w }] : [];
  });

  return (
    <Screen
      footer={
        <div className="bar">
          <button className="btn" onClick={onBack}>
            {t.back}
          </button>
          {list.length > 0 && (
            <button className="btn pri" onClick={onWallpaper}>
              {t.wallpaper}
            </button>
          )}
        </div>
      }
    >
      <h1>{t.title}</h1>
      <p className="mut">{t.lead}</p>
      {list.length === 0 && <div className="card mut">{t.empty}</div>}
      {list.map(({ u, w }) => (
        <div className="card stk" key={w.id}>
          <div className="hd" style={{ alignItems: 'center' }}>
            <div>
              <div className="w2">{w.word}</div>
              <div className="ipa">
                {w.pos} · {w.ipa} · {w.level}
              </div>
            </div>
            <SpeakButton text={w.word} />
          </div>
          <p className="tr">{w.tr}</p>
          <div className="lrow" style={{ gridTemplateColumns: 'auto minmax(0,1fr) auto' }}>
            <span className="small mut">{t.wrongCount(u.wrongCount)}</span>
            <ProgressBar value={u.correctStreak} max={CORRECT_STREAK_TO_LEAVE} label={w.word} />
            <span className="small">{t.progress(u.correctStreak, CORRECT_STREAK_TO_LEAVE)}</span>
          </div>
        </div>
      ))}
    </Screen>
  );
}
