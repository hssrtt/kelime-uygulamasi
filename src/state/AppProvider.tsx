import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { openAppDB, requestPersistentStorage, type AppDatabase } from '../db/db';
import {
  loadUserData,
  resetAll as resetDB,
  saveAnswer,
  saveLog,
  saveProfile,
  saveSession,
  saveStreak,
  type UserData,
} from '../db/repository';
import { defaultProfile, type Profile, type SavedSession } from '../db/schema';
import { bumpStreak, emptyStreak } from '../domain/streak';
import { dayKey } from '../domain/time';
import { applyStudyAnswer, getLog, type StudyAnswer } from './logic';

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

  const resetAll = useCallback(async () => {
    if (dbRef.current) await resetDB(dbRef.current);
    setData(() => emptyData());
  }, [setData]);

  const reload = useCallback(async () => {
    if (!dbRef.current) return;
    const data = await loadUserData(dbRef.current);
    setData(() => data);
  }, [setData]);

  const value = useMemo<AppContextValue>(
    () => ({
      data: state.data,
      canStore: state.db !== null,
      updateProfile,
      recordStudyAnswer,
      setSession,
      completeDailySession,
      addActiveSeconds,
      resetAll,
      reload,
      db: state.db,
    }),
    [state, updateProfile, recordStudyAnswer, setSession, completeDailySession, addActiveSeconds, resetAll, reload],
  );

  if (!state.ready) return <>{loading}</>;
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp, AppProvider içinde kullanılmalı');
  return ctx;
}
