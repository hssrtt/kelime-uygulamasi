import { useCallback } from 'react';
import { BottomNav } from './components/BottomNav';
import { Screen } from './components/Screen';
import { WORDS, getWord } from './data/words';
import type { AppDatabase } from './db/db';
import type { SavedSession } from './db/schema';
import { planToday } from './domain/scheduler';
import { dayKey } from './domain/time';
import { useActivityTimer } from './hooks/useActivityTimer';
import { useRoute } from './hooks/useRoute';
import { useTheme } from './hooks/useTheme';
import { strings } from './i18n/strings';
import { isTab, type TabId } from './navigation';
import { Home } from './screens/Home';
import { LoadingScreen } from './screens/LoadingScreen';
import { Onboarding } from './screens/Onboarding';
import { PlaceholderScreen } from './screens/PlaceholderScreen';
import { SessionDone } from './screens/SessionDone';
import { Study } from './screens/study/Study';
import { SpeechProvider } from './speech/SpeechProvider';
import { SpeechSettings } from './speech/SpeechSettings';
import { AppProvider, useApp } from './state/AppProvider';
import { getLog, resumableSession } from './state/logic';

function newDailySession(data: ReturnType<typeof useApp>['data']): SavedSession | null {
  const now = Date.now();
  const plan = planToday({
    words: WORDS,
    cards: data.cards,
    now,
    newPerDay: data.profile.newPerDay,
    newStartedToday: getLog(data, now).newStarted,
    level: data.profile.level,
  });
  const queue = [...plan.due, ...plan.fresh];
  if (!queue.length) return null;
  return { kind: 'daily', queue, total: queue.length, done: 0, answered: 0, correct: 0, startedAt: now, day: dayKey(now), wrongIds: [] };
}

function Main() {
  const { data, updateProfile, setSession, addActiveSeconds } = useApp();
  const [route, navigate] = useRoute({ name: 'home' });
  const onboarded = data.profile.name !== '';
  useTheme(data.profile.theme);
  useActivityTimer(onboarded, addActiveSeconds);

  const start = useCallback(() => {
    const s = newDailySession(data);
    if (!s) return;
    setSession(s);
    navigate({ name: 'study', session: s });
  }, [data, setSession, navigate]);

  const resume = useCallback(() => {
    const s = resumableSession(data, Date.now());
    if (!s) return;
    // Listeden kaldırılmış kelimeler varsa kuyruktan çıkarılır.
    const queue = s.queue.filter((id) => getWord(id));
    if (!queue.length) {
      setSession(null);
      return;
    }
    const session = queue.length === s.queue.length ? s : { ...s, queue };
    if (session !== s) setSession(session);
    navigate({ name: 'study', session });
  }, [data, setSession, navigate]);

  if (!onboarded) return <Onboarding onDone={(name) => updateProfile({ name, level: 'B1' })} />;

  const onTab = (tab: TabId) => navigate({ name: tab });

  switch (route.name) {
    case 'study':
      return (
        <Study
          initial={route.session}
          onExit={() => navigate({ name: 'home' })}
          onFinish={(summary) => navigate({ name: 'done', summary })}
        />
      );
    case 'done':
      return <SessionDone summary={route.summary} onHome={() => navigate({ name: 'home' })} />;
    case 'home':
      return <Home onStart={start} onResume={resume} onTab={onTab} />;
  }

  if (!isTab(route)) return null;
  return (
    <Screen footer={<BottomNav active={route.name} onSelect={onTab} />}>
      <PlaceholderScreen title={strings.screens[route.name].title} />
      {route.name === 'settings' && (
        <SpeechSettings
          rate={data.profile.speechRate}
          voiceURI={data.profile.voiceURI}
          onRateChange={(speechRate) => updateProfile({ speechRate })}
          onVoiceChange={(voiceURI) => updateProfile({ voiceURI })}
        />
      )}
    </Screen>
  );
}

function WithSpeech() {
  const { data } = useApp();
  return (
    <SpeechProvider rate={data.profile.speechRate} voiceURI={data.profile.voiceURI}>
      <Main />
    </SpeechProvider>
  );
}

export function App({ openDB }: { openDB?: () => Promise<AppDatabase> } = {}) {
  return (
    <AppProvider loading={<LoadingScreen />} openDB={openDB}>
      <WithSpeech />
    </AppProvider>
  );
}
