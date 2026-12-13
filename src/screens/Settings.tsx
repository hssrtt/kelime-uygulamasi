import { useEffect, useState, type ChangeEvent } from 'react';
import { BottomNav } from '../components/BottomNav';
import { Screen } from '../components/Screen';
import { Segmented } from '../components/Segmented';
import { LEVELS, type Level } from '../data/types';
import { BackupError, backupFileName, parseBackup } from '../db/backup';
import type { ThemePreference } from '../hooks/useTheme';
import { strings } from '../i18n/strings';
import type { TabId } from '../navigation';
import { SpeechSettings } from '../speech/SpeechSettings';
import { useApp } from '../state/AppProvider';
import { saveFile } from '../utils/saveFile';

interface Props {
  onTab: (tab: TabId) => void;
  onPlacement: () => void;
  onAfterReset: () => void;
}

export function Settings({ onTab, onPlacement, onAfterReset }: Props) {
  const t = strings.settings;
  const { data, canStore, updateProfile, exportBackup, importBackup, resetAll } = useApp();
  const p = data.profile;
  const [name, setName] = useState(p.name);
  const [msg, setMsg] = useState('');
  const [resetArm, setResetArm] = useState(false);
  // Yedek geri yüklenince ad alanı da güncellensin.
  useEffect(() => setName(p.name), [p.name]);

  const doExport = () => {
    try {
      const json = JSON.stringify(exportBackup());
      const file = new File([json], backupFileName(), { type: 'application/json' });
      void saveFile(file).then((r) => r !== 'cancelled' && setMsg(t.backupSaved));
    } catch {
      setMsg(t.backupFailed);
    }
  };

  const doImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      await importBackup(parseBackup(await f.text()));
      setMsg(t.backupRestored);
    } catch (err) {
      setMsg(err instanceof BackupError ? t.backupInvalid : t.backupFailed);
    }
  };

  return (
    <Screen footer={<BottomNav active="settings" onSelect={onTab} />}>
      <h1>{strings.screens.settings.title}</h1>

      <div className="card stk">
        <label className="f">
          {t.name}
          <input
            type="text"
            value={name}
            maxLength={30}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => (name.trim() ? updateProfile({ name: name.trim() }) : setName(p.name))}
          />
        </label>
      </div>

      <div className="card stk">
        <label className="f">
          <span>
            {t.newPerDay}: <output>{p.newPerDay}</output>
          </span>
          <input
            type="range"
            aria-label={t.newPerDay}
            min={5}
            max={20}
            step={1}
            value={p.newPerDay}
            onChange={(e) => updateProfile({ newPerDay: Number(e.target.value) })}
          />
        </label>
        <label className="f">
          {t.retention}
          <select value={p.retention} onChange={(e) => updateProfile({ retention: Number(e.target.value) })}>
            {[0.85, 0.9, 0.95].map((r) => (
              <option key={r} value={r}>
                %{Math.round(r * 100)}
              </option>
            ))}
          </select>
        </label>
        <p className="mut small">{t.retentionHint}</p>
        <span className="f">{t.level}</span>
        <Segmented<Level>
          label={t.level}
          options={LEVELS.map((l) => ({ value: l, label: l }))}
          value={p.level}
          onChange={(level) => updateProfile({ level })}
        />
        <button className="btn" style={{ flex: 'none' }} onClick={onPlacement}>
          {t.placement}
        </button>
      </div>

      <div className="card stk">
        <span className="f">{t.theme}</span>
        <Segmented<ThemePreference>
          label={t.theme}
          options={(['auto', 'light', 'dark'] as const).map((k) => ({ value: k, label: t.themes[k] }))}
          value={p.theme}
          onChange={(theme) => updateProfile({ theme })}
        />
      </div>

      <SpeechSettings
        rate={p.speechRate}
        voiceURI={p.voiceURI}
        onRateChange={(speechRate) => updateProfile({ speechRate })}
        onVoiceChange={(voiceURI) => updateProfile({ voiceURI })}
      />

      <div className="card stk" id="backup">
        <h2>{t.backupTitle}</h2>
        <p className="small mut">{t.backupBody}</p>
        <button className="btn" style={{ flex: 'none' }} onClick={doExport}>
          {t.backupExport}
        </button>
        {canStore && (
          <>
            <label className="btn file-btn" style={{ flex: 'none' }}>
              {t.backupImport}
              <input type="file" accept="application/json,.json" onChange={(e) => void doImport(e)} />
            </label>
            <p className="small mut">{t.backupImportHint}</p>
          </>
        )}
        {msg && (
          <p className="small" role="status">
            {msg}
          </p>
        )}
      </div>

      <div className="card stk">
        <h2>{t.resetTitle}</h2>
        {resetArm ? (
          <>
            <p className="small danger">{t.resetConfirm}</p>
            <div className="bar" style={{ padding: 0 }}>
              <button className="btn" onClick={() => setResetArm(false)}>
                {t.resetNo}
              </button>
              <button
                className="btn again"
                onClick={() => {
                  void resetAll().then(onAfterReset);
                }}
              >
                {t.resetYes}
              </button>
            </div>
          </>
        ) : (
          <button className="btn again" style={{ flex: 'none' }} onClick={() => setResetArm(true)}>
            {t.reset}
          </button>
        )}
      </div>
      <p className="mut small">{t.footer}</p>
    </Screen>
  );
}
