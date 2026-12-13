import { useCallback } from 'react';
import { WORDS, getWord } from './data/words';
import type { AppDatabase } from './db/db';
import type { SavedSession } from './db/schema';
import type { UserData } from './db/repository';
import { buildQuiz, scoreQuiz, isRight } from './domain/quiz';
import { planToday } from './domain/scheduler';
import { dayKey } from './domain/time';
import { weeklyWordIds } from './domain/weekly';
import { useActivityTimer } from './hooks/useActivityTimer';
import { useRoute } from './hooks/useRoute';
import { useTheme } from './hooks/useTheme';
import type { TabId } from './navigation';
import { Home } from './screens/Home';
import { LoadingScreen } from './screens/LoadingScreen';
import { Onboarding } from './screens/Onboarding';
import { Placement } from './screens/Placement';
import { QuizQuestions } from './screens/quiz/QuizQuestions';
import { QuizResult } from './screens/quiz/QuizResult';
import { QuizSetup, quizPool } from './screens/quiz/QuizSetup';
import { SessionDone } from './screens/SessionDone';
import { Settings } from './screens/Settings';
import { Stats } from './screens/Stats';
import { Study } from './screens/study/Study';
import { Wallpaper } from './screens/Wallpaper';
import { UnknownWords } from './screens/UnknownWords';
import { WeeklyDone } from './screens/WeeklyDone';
import { Words } from './screens/Words';
import { SpeechProvider } from './speech/SpeechProvider';
import { AppProvider, useApp } from './state/AppProvider';
import { getLog, resumableSession } from './state/logic';

function newSession(kind: SavedSession['kind'], queue: string[], now: number): SavedSession | null {
  if (!queue.length) return null;
  return { kind, queue, total: queue.length, done: 0, answered: 0, correct: 0, startedAt: now, day: dayKey(now), wrongIds: [] };
}

function dailyQueue(data: UserData, now: number): string[] {
  const plan = planToday({
    words: WORDS,
    cards: data.cards,
    now,
    newPerDay: data.profile.newPerDay,
    newStartedToday: getLog(data, now).newStarted,
    level: data.profile.level,
  });
  return [...plan.due, ...plan.fresh];
}

function Main() {
  const { data, updateProfile, setSession, addActiveSeconds, recordQuiz } = useApp();
  const [route, navigate] = useRoute({ name: 'home' });
  const onboarded = data.profile.name !== '';
  useTheme(data.profile.theme);
  useActivityTimer(onboarded, addActiveSeconds);

  const begin = useCallback(
    (s: SavedSession | null) => {
      if (!s) return;
      setSession(s);
      navigate({ name: 'study', session: s });
    },
    [setSession, navigate],
  );

  const resume = useCallback(() => {
    const s = resumableSession(data, Date.now());
    if (!s) return;
    // Listeden kaldırılmış kelimeler varsa kuyruktan çıkarılır.
    const queue = s.queue.filter((id) => getWord(id));
    if (!queue.length) return setSession(null);
    const session = queue.length === s.queue.length ? s : { ...s, queue };
    if (session !== s) setSession(session);
    navigate({ name: 'study', session });
  }, [data, setSession, navigate]);

  if (!onboarded) return <Onboarding onDone={(name) => updateProfile({ name, level: 'B1' })} />;

  const onTab = (tab: TabId) => navigate({ name: tab });
  const home = () => navigate({ name: 'home' });

  switch (route.name) {
    case 'home':
      return (
        <Home
          onStart={() => begin(newSession('daily', dailyQueue(data, Date.now()), Date.now()))}
          onResume={resume}
          onWeekly={() => begin(newSession('weekly', weeklyWordIds(data.cards, Date.now()), Date.now()))}
          onUnknown={() => navigate({ name: 'unknown' })}
          onWallpaper={() => navigate({ name: 'wallpaper', from: 'home' })}
          onTab={onTab}
        />
      );
    case 'study':
      return (
        <Study
          key={route.session.startedAt}
          initial={route.session}
          onExit={home}
          onFinish={(summary) => navigate({ name: 'done', summary })}
        />
      );
    case 'done':
      return route.summary.kind === 'weekly' ? (
        <WeeklyDone summary={route.summary} onHome={home} onBackup={() => navigate({ name: 'settings' })} />
      ) : (
        <SessionDone summary={route.summary} onHome={home} />
      );
    case 'unknown':
      return <UnknownWords onBack={home} onWallpaper={() => navigate({ name: 'wallpaper', from: 'unknown' })} />;
    case 'wallpaper':
      return <Wallpaper onBack={() => navigate({ name: route.from })} />;
    case 'quiz':
      return (
        <QuizSetup
          onTab={onTab}
          onStart={(level, count) =>
            navigate({ name: 'quizRun', level, retry: false, wordIds: buildQuiz(quizPool(level), count, WORDS).map((q) => q.wordId) })
          }
        />
      );
    case 'quizRun': {
      const { level, retry, wordIds } = route;
      return (
        <QuizQuestions
          key={`${retry}-${wordIds.join()}`}
          questions={buildQuiz(wordIds.map((id) => getWord(id)!), wordIds.length, WORDS)}
          confirmQuit
          onCancel={() => navigate({ name: 'quiz' })}
          onEnd={(answers, secs) => {
            if (!answers.length) return navigate({ name: 'quiz' });
            const s = scoreQuiz(answers);
            recordQuiz(
              answers.map((a) => ({ wordId: a.wordId, correct: isRight(a) })),
              retry ? null : { t: Date.now(), level, count: s.count, correct: s.correct, score: s.score },
            );
            navigate({ name: 'quizResult', result: { level, retry, answers, secs } });
          }}
        />
      );
    }
    case 'quizResult':
      return (
        <QuizResult
          result={route.result}
          onRetry={(ids) => navigate({ name: 'quizRun', level: route.result.level, retry: true, wordIds: ids })}
          onFinish={() => navigate({ name: 'quiz' })}
        />
      );
    case 'placement':
      return <Placement onClose={() => navigate({ name: 'settings' })} />;
    case 'words':
      return <Words onTab={onTab} />;
    case 'stats':
      return <Stats onTab={onTab} />;
    case 'settings':
      return <Settings onTab={onTab} onPlacement={() => navigate({ name: 'placement' })} onAfterReset={home} />;
  }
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
