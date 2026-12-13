import { useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { Screen } from './components/Screen';
import { useTheme } from './hooks/useTheme';
import { strings } from './i18n/strings';
import type { TabId } from './navigation';
import { PlaceholderScreen } from './screens/PlaceholderScreen';
import { SpeechProvider } from './speech/SpeechProvider';
import { SpeechSettings } from './speech/SpeechSettings';

export function App() {
  const [tab, setTab] = useState<TabId>('home');
  // Geçici: 6. adımda IndexedDB'deki profile bağlanacak.
  const [rate, setRate] = useState(0.9);
  const [voiceURI, setVoiceURI] = useState<string | null>(null);
  useTheme('auto');

  return (
    <SpeechProvider rate={rate} voiceURI={voiceURI}>
      <Screen footer={<BottomNav active={tab} onSelect={setTab} />}>
        <PlaceholderScreen title={strings.screens[tab].title} />
        {tab === 'settings' && (
          <SpeechSettings rate={rate} voiceURI={voiceURI} onRateChange={setRate} onVoiceChange={setVoiceURI} />
        )}
      </Screen>
    </SpeechProvider>
  );
}
