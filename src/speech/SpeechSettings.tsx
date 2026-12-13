import { strings } from '../i18n/strings';
import { SpeakButton } from './SpeakButton';
import { useSpeech } from './SpeechProvider';

interface Props {
  rate: number;
  voiceURI: string | null;
  onRateChange: (rate: number) => void;
  onVoiceChange: (voiceURI: string | null) => void;
}

/** Ayarlar ekranındaki telaffuz kartı: ses seçimi, hız ve deneme. */
export function SpeechSettings({ rate, voiceURI, onRateChange, onVoiceChange }: Props) {
  const t = strings.speech;
  const { status, englishVoices, voice } = useSpeech();

  return (
    <div className="card stk">
      <h2>{t.settingsTitle}</h2>
      {status === 'unsupported' ? (
        <p className="small">{t.unsupported}</p>
      ) : (
        <>
          <label className="f">
            <span>
              {t.rate}: <output>{rate.toFixed(1)}</output>
            </span>
            <input
              type="range"
              aria-label={t.rate}
              min={0.6}
              max={1.2}
              step={0.1}
              value={rate}
              onChange={(e) => onRateChange(Number(e.target.value))}
            />
          </label>
          {status === 'loading' && <p className="small mut">{t.loading}</p>}
          {englishVoices.length > 0 && (
            <label className="f">
              {t.voice}
              <select
                value={voiceURI && englishVoices.some((v) => v.voiceURI === voiceURI) ? voiceURI : ''}
                onChange={(e) => onVoiceChange(e.target.value || null)}
              >
                <option value="">
                  {t.voiceAuto}
                  {voice ? ` · ${voice.name}` : ''}
                </option>
                {englishVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang}, {v.localService ? t.offline : t.online})
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="hd" style={{ alignItems: 'center' }}>
            <span>{t.test}</span>
            <SpeakButton text={t.testSentence} label={t.test} />
          </div>
          {status === 'no-english' && <p className="small danger">{t.missingTitle}</p>}
        </>
      )}
    </div>
  );
}
