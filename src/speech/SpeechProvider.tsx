import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  chooseVoice,
  installUnlockOnFirstGesture,
  isSpeechSupported,
  isSpeechUnlocked,
  loadVoices,
  onVoicesChanged,
  rankVoices,
  speak as speakRaw,
  type SpeakResult,
  type SpeechStatus,
} from './speech';

interface SpeechContextValue {
  status: SpeechStatus;
  voice: SpeechSynthesisVoice | null;
  /** Ayarlardaki ses listesi için cihazdaki İngilizce sesler. */
  englishVoices: SpeechSynthesisVoice[];
  /** Dinleme alıştırması kullanılabilir mi? */
  canListen: boolean;
  speak: (text: string) => Promise<SpeakResult>;
  /** Son seslendirme hata verdiyse true (ses paketi uyarısı gösterilir). */
  lastFailed: boolean;
}

const SpeechContext = createContext<SpeechContextValue | null>(null);

interface Props {
  rate: number;
  voiceURI: string | null;
  children: ReactNode;
}

export function SpeechProvider({ rate, voiceURI, children }: Props) {
  const supported = isSpeechSupported();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(supported ? null : []);
  const [lastFailed, setLastFailed] = useState(false);

  useEffect(() => {
    if (!supported) return;
    let alive = true;
    const refresh = () =>
      void loadVoices().then((vs) => {
        if (alive) setVoices(vs);
      });
    refresh();
    const offChange = onVoicesChanged(refresh);
    const offUnlock = installUnlockOnFirstGesture();
    return () => {
      alive = false;
      offChange();
      offUnlock();
    };
  }, [supported]);

  const voice = useMemo(() => (voices ? chooseVoice(voices, voiceURI) : null), [voices, voiceURI]);
  const englishVoices = useMemo(() => (voices ? rankVoices(voices) : []), [voices]);

  let status: SpeechStatus;
  if (!supported) status = 'unsupported';
  else if (voices === null) status = 'loading';
  // Liste boş geldiyse (bazı iOS sürümleri) dil koduyla denemeye devam edilir.
  else if (voices.length > 0 && !voice) status = 'no-english';
  else status = 'ready';

  const speak = useCallback(
    async (text: string) => {
      const r = await speakRaw(text, { voice, rate });
      setLastFailed(r !== 'ok');
      return r;
    },
    [voice, rate],
  );

  const value: SpeechContextValue = {
    status,
    voice,
    englishVoices,
    canListen: status === 'ready' && voice !== null && !lastFailed,
    speak,
    lastFailed,
  };
  return <SpeechContext.Provider value={value}>{children}</SpeechContext.Provider>;
}

export function useSpeech(): SpeechContextValue {
  const ctx = useContext(SpeechContext);
  if (!ctx) throw new Error('useSpeech, SpeechProvider içinde kullanılmalı');
  return ctx;
}

export { isSpeechUnlocked };
