import { useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { Screen } from './components/Screen';
import { useTheme } from './hooks/useTheme';
import { strings } from './i18n/strings';
import type { TabId } from './navigation';
import { PlaceholderScreen } from './screens/PlaceholderScreen';

export function App() {
  const [tab, setTab] = useState<TabId>('home');
  useTheme('auto');

  return (
    <Screen footer={<BottomNav active={tab} onSelect={setTab} />}>
      <PlaceholderScreen title={strings.screens[tab].title} />
    </Screen>
  );
}
