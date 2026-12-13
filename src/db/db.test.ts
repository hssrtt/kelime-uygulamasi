import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { newCard, review } from '../domain/fsrs';
import { openAppDB, type AppDatabase } from './db';
import { migrations, runMigrations } from './migrations';
import {
  MAX_TESTS,
  addTest,
  loadUserData,
  resetAll,
  saveAnswer,
  saveProfile,
  saveSession,
} from './repository';
import { DB_VERSION, STORES, defaultProfile, emptyLog, type SavedSession } from './schema';

let n = 0;
const freshDB = () => openAppDB(`test-${++n}`);
const T = new Date(2026, 5, 1, 10).getTime();

const session = (queue: string[]): SavedSession => ({
  kind: 'daily', queue, total: queue.length, done: 0, answered: 0, correct: 0, startedAt: T, day: '2026-06-01', wrongIds: [],
});

describe('veritabanı', () => {
  it('ilk açılışta tüm tablolar oluşur ve varsayılanlar döner', async () => {
    const db = await freshDB();
    expect([...db.objectStoreNames].sort()).toEqual([...STORES].sort());
    expect(db.version).toBe(DB_VERSION);
    const data = await loadUserData(db);
    expect(data.profile).toEqual(defaultProfile());
    expect(data).toMatchObject({ cards: {}, log: {}, unknown: {}, tests: [], weekly: [], session: null });
    expect(data.streak).toEqual({ last: null, count: 0 });
  });

  it('veri, bağlantı kapanıp yeniden açılınca korunur', async () => {
    const name = `persist-${++n}`;
    let db: AppDatabase = await openAppDB(name);
    await saveProfile(db, { ...defaultProfile(), name: 'Hasret', newPerDay: 15 });
    db.close();
    db = await openAppDB(name);
    expect((await loadUserData(db)).profile).toMatchObject({ name: 'Hasret', newPerDay: 15 });
  });

  it('eski kayıtta olmayan ayarlar varsayılanla tamamlanır', async () => {
    const db = await freshDB();
    await db.put('meta', { name: 'A' } as never, 'profile');
    expect((await loadUserData(db)).profile).toEqual({ ...defaultProfile(), name: 'A' });
  });

  it('bir cevabın tüm etkileri birlikte yazılır', async () => {
    const db = await freshDB();
    const card = review(newCard(), 1, T, 0.9);
    const entry = { wordId: 'work.deadline', addedAt: T, wrongCount: 1, correctStreak: 0, lastWrongAt: T };
    await saveAnswer(db, {
      wordId: 'work.deadline', card, day: '2026-06-01', log: { ...emptyLog(), answers: 1 },
      unknown: { kind: 'put', entry }, session: session(['a', 'work.deadline']),
    });
    let data = await loadUserData(db);
    expect(data.cards['work.deadline']).toEqual(card);
    expect(data.log['2026-06-01']?.answers).toBe(1);
    expect(data.unknown['work.deadline']).toEqual(entry);
    expect(data.session?.queue).toEqual(['a', 'work.deadline']);

    await saveAnswer(db, {
      wordId: 'work.deadline', card, day: '2026-06-01', log: emptyLog(),
      unknown: { kind: 'remove', wordId: 'work.deadline' }, session: null,
    });
    data = await loadUserData(db);
    expect(data.unknown).toEqual({});
    expect(data.session).toBeNull();
  });

  it('kelime testlerinden yalnızca son 100 tanesi saklanır', async () => {
    const db = await freshDB();
    for (let i = 0; i < MAX_TESTS + 5; i++) await addTest(db, { t: i, level: 'B1', count: 50, correct: i, score: i });
    const { tests } = await loadUserData(db);
    expect(tests).toHaveLength(MAX_TESTS);
    expect(tests[0]?.t).toBe(5);
    expect(tests.at(-1)?.t).toBe(MAX_TESTS + 4);
  });

  it('sıfırlama tüm veriyi siler', async () => {
    const db = await freshDB();
    await saveProfile(db, { ...defaultProfile(), name: 'X' });
    await saveSession(db, session(['a']));
    await resetAll(db);
    const data = await loadUserData(db);
    expect(data.profile.name).toBe('');
    expect(data.session).toBeNull();
  });
});

describe('migration', () => {
  it('her sürüm için bir adım var', () => {
    expect(migrations).toHaveLength(DB_VERSION);
  });

  it('eksik adım hata verir', () => {
    expect(() => runMigrations({} as never, DB_VERSION, DB_VERSION + 1, {} as never)).toThrow(/Eksik migration/);
  });
});
