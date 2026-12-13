import { useState } from 'react';
import { Icon } from '../components/icons';
import { strings } from '../i18n/strings';
import { NoVoiceSheet } from './NoVoiceSheet';
import { useSpeech } from './SpeechProvider';

interface Props {
  text: string;
  /** Erişilebilir ad; varsayılan "Kelimeyi dinle". */
  label?: string;
  size?: 'sm' | 'md' | 'big';
}

/**
 * Hoparlör butonu. Her zaman görünür (prototipte ses bulunamayınca gizleniyordu).
 * Ses yoksa ya da çalınamazsa dokununca yükleme rehberi açılır.
 */
export function SpeakButton({ text, label = strings.speech.playWord, size = 'md' }: Props) {
  const { status, speak } = useSpeech();
  const [playing, setPlaying] = useState(false);
  const [help, setHelp] = useState<null | 'missing' | 'failed'>(null);

  if (status === 'unsupported') return null;

  const onClick = () => {
    if (status === 'no-english') {
      setHelp('missing');
      return;
    }
    setPlaying(true);
    // speak() dokunuşun içinde senkron başlar (iOS kuralı); sonucu sonradan gelir.
    void speak(text).then((r) => {
      setPlaying(false);
      if (r === 'error') setHelp('failed');
    });
  };

  return (
    <>
      <button
        type="button"
        className={`spk${size === 'md' ? '' : ` ${size}`}`}
        aria-label={label}
        data-playing={playing || undefined}
        onClick={onClick}
      >
        <Icon name="speaker" />
      </button>
      {help && <NoVoiceSheet reason={help} onClose={() => setHelp(null)} />}
    </>
  );
}
