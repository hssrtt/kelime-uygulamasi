import { useMemo, useState } from 'react';
import { Screen } from '../components/Screen';
import { Segmented } from '../components/Segmented';
import { getWord } from '../data/words';
import type { VisualMode } from '../db/schema';
import { rankUnknown } from '../domain/unknownWords';
import { strings } from '../i18n/strings';
import { useApp } from '../state/AppProvider';
import { saveFile } from '../utils/saveFile';
import { effectiveMode } from '../wallpaper/content';
import { useWordVisual } from '../wallpaper/useWordVisual';
import { WallpaperGuideSheet } from '../wallpaper/WallpaperGuideSheet';
import { WallpaperPreview } from '../wallpaper/WallpaperPreview';

const t = strings.wallpaper;

/** Bilinmeyen kelimelerden duvar kağıdı üretir (feedback 4.2). Kaydetme, telefonun paylaşım menüsüyle yapılır. */
export function Wallpaper({ onBack }: { onBack: () => void }) {
  const { data, db } = useApp();
  // Liste ekran açıkken sabit kalır; "Sonraki kelime" sırayla döner.
  const [words] = useState(() => rankUnknown(Object.values(data.unknown)).flatMap((u) => getWord(u.wordId) ?? []));
  const [index, setIndex] = useState(0);
  const word = words[index] ?? null;
  const { visual, busy, notice, setMode, another } = useWordVisual(db, word);
  const [file, setFile] = useState<File | null>(null);
  const [saved, setSaved] = useState(false);
  const [guide, setGuide] = useState(false);

  const modes = useMemo(
    () => [
      { value: 'photo' as VisualMode, label: t.modePhoto },
      { value: 'text' as VisualMode, label: t.modeText },
    ],
    [],
  );

  const back = (
    <button className="btn" onClick={onBack}>
      {t.back}
    </button>
  );

  if (!word) {
    return (
      <Screen footer={<div className="bar">{back}</div>}>
        <h1>{t.title}</h1>
        <div className="card wp-empty stk">
          <p className="w2">{t.empty}</p>
          <p className="mut" lang="en">
            {t.emptyEn}
          </p>
          <p className="small mut">{t.emptyHint}</p>
        </div>
      </Screen>
    );
  }

  const photo = visual?.photo ?? null;
  const drawn = visual ? effectiveMode(visual.mode, photo) : null;

  const save = () => {
    if (!file) return;
    // Paylaşım menüsü dokunuşun içinde açılmalı; dosya önceden hazırlandı.
    void saveFile(file).then((r) => setSaved(r !== 'cancelled'));
  };

  return (
    <Screen
      footer={
        <>
          <div className="bar" style={{ paddingBottom: 0 }}>
            <button
              className="btn"
              disabled={words.length < 2}
              onClick={() => {
                setSaved(false);
                setIndex((i) => (i + 1) % words.length);
              }}
            >
              {t.next}
            </button>
            <button className="btn" disabled={!visual || visual.mode !== 'photo' || busy !== null} onClick={() => (setSaved(false), another())}>
              {t.another}
            </button>
          </div>
          <div className="bar">
            {back}
            <button className="btn pri" disabled={!file || busy !== null} onClick={save}>
              {t.save}
            </button>
          </div>
        </>
      }
    >
      <div className="hd" style={{ alignItems: 'baseline' }}>
        <h1>{t.title}</h1>
        <span className="small mut">{t.counter(index + 1, words.length)}</span>
      </div>
      <p className="small mut" style={{ margin: 0 }}>
        {t.lead}
      </p>

      {visual && (
        <Segmented label={t.modeLabel} options={modes} value={visual.mode} onChange={(m) => (setSaved(false), setMode(m))} />
      )}

      {busy === 'searching' && (
        <p className="small mut" role="status">
          {t.searching}
        </p>
      )}
      {notice && (
        <div className="card note small" role="status">
          {t.errors[notice]}
          {visual?.mode === 'photo' && !photo && <> {t.fallback}</>}
        </div>
      )}
      {saved && (
        <div className="card note small" role="status">
          {t.saved}
        </div>
      )}
      {visual && drawn ? (
        <WallpaperPreview word={word} mode={drawn} photo={photo} onFile={setFile} />
      ) : (
        <div className="card mut" role="status">
          {t.preparing}
        </div>
      )}

      {drawn === 'photo' && photo && (
        <p className="small mut" style={{ textAlign: 'center' }}>
          {t.credit(photo.photographer)} ·{' '}
          <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
            {t.creditLink}
          </a>
        </p>
      )}
      <button className="btn" style={{ flex: 'none' }} onClick={() => setGuide(true)}>
        {strings.wallpaperGuide.open}
      </button>
      {guide && <WallpaperGuideSheet onClose={() => setGuide(false)} />}
    </Screen>
  );
}
