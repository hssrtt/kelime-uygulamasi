import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { openAppDB, requestPersistentStorage, type AppDatabase } from '../db/db';
import { buildBackup, restoreBackup as restoreDB, type BackupFile } from '../db/backup';
import {
  addTest,
  addWeekly,
  applyUnknownUpdate,
  loadUserData,
  resetAll as resetDB,
  saveCard,
  saveAnswer,
  saveLog,
  saveProfile,
  saveSession,
  saveStreak,
  type UserData,
} from '../db/repository';
import { defaultProfile, type Profile, type SavedSession, type TestRecord } from '../db/schema';
import type { UnknownUpdate } from '../domain/unknownWords';
import { bumpStreak, emptyStreak } from '../domain/streak';
import { dayKey } from '../domain/time';
import { addToStudyList as addToList, applyStudyAnswer, applyUnknownAnswers, getLog, type StudyAnswer } from './logic';

const emptyData = (): UserData => ({
  profile: defaultProfile(),
  streak: emptyStreak(),
  cards: {},
  log: {},
  unknown: {},
  tests: [],
  weekly: [],
  session: null,
});

interface AppContextValue {
  data: UserData;
  /** false: IndexedDB açılamadı (ör. gizli sekme); ilerleme kaydedilmiyor. */
  canStore: boolean;
  updateProfile: (patch: Partial<Profile>) => void;
  recordStudyAnswer: (a: Omit<StudyAnswer, 'now'>) => void;
  setSession: (s: SavedSession | null) => void;
  completeDailySession: () => void;
  addActiveSeconds: (secs: number) => void;
  /** Haftalık değerlendirme cevabı: FSRS'ye dokunmaz, yalnızca bilinmeyen kelimeleri günceller. */
  recordWeeklyAnswer: (a: { wordId: string; correct: boolean; session: SavedSession | null }) => void;
  completeWeeklySession: (score: number) => void;
  /** Kelime testi bitti: cevaplar bilinmeyen kelimelere işlenir; record null ise (tekrar testi) kaydedilmez. */
  recordQuiz: (answers: { wordId: string; correct: boolean }[], record: TestRecord | null) => void;
  addToStudyList: (ids: string[]) => void;
  exportBackup: () => BackupFile;
  importBackup: (data: Parameters<typeof restoreDB>[1]) => Promise<void>;
  resetAll: () => Promise<void>;
  /** Yedek geri yüklendikten sonra veriyi yeniden okur. */
  reload: () => Promise<void>;
  db: AppDatabase | null;
}

const AppContext = createContext<AppContextValue | null>(null);

/** Hata ayıklama ve testler için: veritabanı açma işlevi değiştirilebilir. */
interface Props {
  children: ReactNode;
  openDB?: () => Promise<AppDatabase>;
  loading: ReactNode;
}

export function AppProvider({ children, openDB = openAppDB, loading }: Props) {
  const [state, setState] = useState<{ db: AppDatabase | null; data: UserData; ready: boolean }>({
    db: null,
    data: emptyData(),
    ready: false,
  });
  const dataRef = useRef(state.data);
  dataRef.current = state.data;
  const dbRef = useRef<AppDatabase | null>(null);

  useEffect(() => {
    let alive = true;
    openDB()
      .then(async (db) => {
        const data = await loadUserData(db);
        if (!alive) return;
        dbRef.current = db;
        setState({ db, data, ready: true });
        if (data.profile.name) void requestPersistentStorage();
      })
      .catch(() => alive && setState((s) => ({ ...s, ready: true })));
    return () => {
      alive = false;
    };
  }, [openDB]);

  const setData = useCallback((fn: (d: UserData) => UserData) => {
    dataRef.current = fn(dataRef.current);
    setState((s) => ({ ...s, data: dataRef.current }));
  }, []);

  /** Yazma hataları uygulamayı durdurmaz; bellekteki durum geçerli kalır. */
  const persist = useCallback((fn: (db: AppDatabase) => Promise<void>) => {
    const db = dbRef.current;
    if (db) fn(db).catch((e: unknown) => console.error('Kayıt hatası', e));
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<Profile>) => {
      const wasNew = !dataRef.current.profile.name;
      setData((d) => ({ ...d, profile: { ...d.profile, ...patch } }));
      persist((db) => saveProfile(db, dataRef.current.profile));
      if (wasNew && patch.name) void requestPersistentStorage();
    },
    [setData, persist],
  );

  const recordStudyAnswer = useCallback(
    (a: Omit<StudyAnswer, 'now'>) => {
      const { data, write } = applyStudyAnswer(dataRef.current, { ...a, now: Date.now() });
      setData(() => data);
      persist((db) => saveAnswer(db, write));
    },
    [setData, persist],
  );

  const setSession = useCallback(
    (s: SavedSession | null) => {
      setData((d) => ({ ...d, session: s }));
      persist((db) => saveSession(db, s));
    },
    [setData, persist],
  );

  const completeDailySession = useCallback(() => {
    setData((d) => ({ ...d, streak: bumpStreak(d.streak, Date.now()), session: null }));
    persist(async (db) => {
      await saveStreak(db, dataRef.current.streak);
      await saveSession(db, null);
    });
  }, [setData, persist]);

  const pendingSecs = useRef(0);
  const addActiveSeconds = useCallback(
    (secs: number) => {
      const now = Date.now();
      const day = dayKey(now);
      setData((d) => {
        const log = getLog(d, now);
        return { ...d, log: { ...d.log, [day]: { ...log, secs: log.secs + secs } } };
      });
      pendingSecs.current += secs;
      // Her saniye yazmak yerine 10 saniyede bir kaydedilir (sayfa gizlenince de).
      if (pendingSecs.current >= 10) {
        pendingSecs.current = 0;
        persist((db) => saveLog(db, day, getLog(dataRef.current, now)));
      }
    },
    [setData, persist],
  );

  useEffect(() => {
    const flush = () => {
      if (document.visibilityState !== 'hidden' || !pendingSecs.current) return;
      pendingSecs.current = 0;
      const now = Date.now();
      persist((db) => saveLog(db, dayKey(now), getLog(dataRef.current, now)));
    };
    document.addEventListener('visibilitychange', flush);
    return () => document.removeEventListener('visibilitychange', flush);
  }, [persist]);

  const persistUnknown = useCallback(
    (updates: UnknownUpdate[]) =>
      persist(async (db) => {
        for (const u of updates) await applyUnknownUpdate(db, u);
      }),
    [persist],
  );

  const recordWeeklyAnswer = useCallback(
    (a: { wordId: string; correct: boolean; session: SavedSession | null }) => {
      const { data, updates } = applyUnknownAnswers(dataRef.current, [a], Date.now());
      setData(() => ({ ...data, session: a.session }));
      persistUnknown(updates);
      persist((db) => saveSession(db, a.session));
    },
    [setData, persist, persistUnknown],
  );

  const completeWeeklySession = useCallback(
    (score: number) => {
      const rec = { t: Date.now(), score };
      setData((d) => ({ ...d, weekly: [...d.weekly, rec].slice(-52), session: null }));
      persist(async (db) => {
        await addWeekly(db, rec);
        await saveSession(db, null);
      });
    },
    [setData, persist],
  );

  const recordQuiz = useCallback(
    (answers: { wordId: string; correct: boolean }[], record: TestRecord | null) => {
      const { data, updates } = applyUnknownAnswers(dataRef.current, answers, Date.now());
      setData(() => (record ? { ...data, tests: [...data.tests, record].slice(-100) } : data));
      persistUnknown(updates);
      if (record) persist((db) => addTest(db, record));
    },
    [setData, persist, persistUnknown],
  );

  const addToStudyList = useCallback(
    (ids: string[]) => {
      setData((d) => addToList(d, ids, Date.now()));
      persist(async (db) => {
        for (const id of ids) {
          const c = dataRef.current.cards[id];
          if (c) await saveCard(db, id, c);
        }
      });
    },
    [setData, persist],
  );

  const exportBackup = useCallback(() => buildBackup(dataRef.current), []);

  const resetAll = useCallback(async () => {
    if (dbRef.current) await resetDB(dbRef.current);
    setData(() => emptyData());
  }, [setData]);

  const reload = useCallback(async () => {
    if (!dbRef.current) return;
    const data = await loadUserData(dbRef.current);
    setData(() => data);
  }, [setData]);

  const importBackup = useCallback(
    async (data: Parameters<typeof restoreDB>[1]) => {
      if (!dbRef.current) throw new Error('Veritabanı yok');
      await restoreDB(dbRef.current, data);
      await reload();
    },
    [reload],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      data: state.data,
      canStore: state.db !== null,
      updateProfile,
      recordStudyAnswer,
      setSession,
      completeDailySession,
      addActiveSeconds,
      recordWeeklyAnswer,
      completeWeeklySession,
      recordQuiz,
      addToStudyList,
      exportBackup,
      importBackup,
      resetAll,
      reload,
      db: state.db,
    }),
    [
      state, updateProfile, recordStudyAnswer, setSession, completeDailySession, addActiveSeconds, recordWeeklyAnswer,
      completeWeeklySession, recordQuiz, addToStudyList, exportBackup, importBackup, resetAll, reload,
    ],
  );

  if (!state.ready) return <>{loading}</>;
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp, AppProvider içinde kullanılmalı');
  return ctx;
}
