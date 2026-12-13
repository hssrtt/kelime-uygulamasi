import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import legacyIds from '../data/legacy-ids.json';
import { newCard, review } from '../domain/fsrs';
import { BackupError, backupFileName, createBackup, parseBackup, restoreBackup } from './backup';
import { openAppDB } from './db';
import { addTest, addWeekly, loadUserData, saveAnswer, saveProfile, saveSession } from './repository';
import { defaultProfile, emptyLog } from './schema';

let n = 0;
const freshDB = () => openAppDB(`backup-${++n}`);
const T = new Date(2026, 5, 1, 10).getTime();

describe('yedekleme', () => {
  it('dışa aktarılan yedek başka bir veritabanına aynen geri yüklenir', async () => {
    const a = await freshDB();
    await saveProfile(a, { ...defaultProfile(), name: 'Hasret', level: 'B2', theme: 'dark' });
    await saveAnswer(a, {
      wordId: 'work.deadline', card: review(newCard(), 1, T, 0.9), day: '2026-06-01',
      log: { secs: 120, answers: 3, correct: 2, newStarted: 1 },
      unknown: { kind: 'put', entry: { wordId: 'work.deadline', addedAt: T, wrongCount: 1, correctStreak: 0, lastWrongAt: T } },
      session: null,
    });
    await addTest(a, { t: T, level: 'mix', count: 50, correct: 40, score: 80 });
    await addWeekly(a, { t: T, score: 90 });

    const file = await createBackup(a, T);
    expect(file).toMatchObject({ app: 'kelime-atolyesi', format: 2, exportedAt: T });

    const b = await freshDB();
    await saveSession(b, { kind: 'daily', queue: ['x'], total: 1, done: 0, answered: 0, correct: 0, startedAt: T, day: 'd', wrongIds: [] });
    await restoreBackup(b, parseBackup(JSON.stringify(file)));
    const [da, db_] = await Promise.all([loadUserData(a), loadUserData(b)]);
    expect(db_).toEqual(da);
  });

  it('dosya adı tarih içerir', () => {
    expect(backupFileName(Date.UTC(2026, 11, 13, 12))).toBe('kelime-atolyesi-yedek-2026-12-13.json');
  });

  it('geçersiz metni reddeder', () => {
    expect(() => parseBackup('merhaba')).toThrow(BackupError);
    expect(() => parseBackup('[]')).toThrow(BackupError);
    expect(() => parseBackup('{"app":"başka"}')).toThrow(BackupError);
    expect(() => parseBackup('{"app":"kelime-atolyesi","format":2,"data":{}}')).toThrow(BackupError);
  });

  it('bilinmeyen kelime kimliklerini ve bozuk ayarları ayıklar', () => {
    const data = parseBackup(
      JSON.stringify({
        app: 'kelime-atolyesi', format: 2, exportedAt: 0,
        data: {
          profile: { name: 'A', newPerDay: 99, retention: 0.5, theme: 'neon', level: 'A2' },
          cards: { 'work.deadline': newCard(1), 'yok.boyle': newCard(1) },
          log: {}, unknown: { 'yok.boyle': {} }, tests: [], weekly: [],
        },
      }),
    );
    expect(Object.keys(data.cards)).toEqual(['work.deadline']);
    expect(data.unknown).toEqual({});
    expect(data.profile).toMatchObject({ newPerDay: 20, retention: 0.9, theme: 'auto', level: 'B1' });
  });
});

describe('prototip yedeğinden içe aktarma', () => {
  const ids = legacyIds as (string | null)[];
  const a2Index = ids.indexOf(null);
  const b1Index = ids.indexOf('work.deadline');
  const learnedIndex = ids.indexOf('work.schedule');

  const proto = {
    v: 1, name: 'Hasret', level: 'A2', newPerDay: 12, retention: 0.95, theme: 'light', rate: 0.8,
    cards: {
      [a2Index]: { s: 3, d: 5, reps: 2, ok: 2, again: 0, lapses: 0, last: T, ivl: 3, due: T },
      [b1Index]: { s: 1, d: 6, reps: 3, ok: 1, again: 2, lapses: 1, last: T, ivl: 1, due: T },
      [learnedIndex]: { s: 20, d: 4, reps: 4, ok: 4, again: 0, lapses: 0, last: T, ivl: 20, due: T },
    },
    log: { '2026-06-01': { secs: 300, ans: 10, ok: 8, nw: 5 } },
    streak: { last: '2026-06-01', count: 4 },
    weekly: [{ t: T, score: 75 }],
    tests: [
      { t: T, lvl: 'A2', n: 50, ok: 40, score: 80 },
      { t: T, lvl: 'B1', n: 50, ok: 30, score: 60 },
    ],
    quizLvl: 'A2', quizN: 75,
  };

  it('kartları yeni kimliklere çevirir, A2’yi atlar', () => {
    const d = parseBackup(JSON.stringify(proto));
    expect(Object.keys(d.cards).sort()).toEqual(['work.deadline', 'work.schedule']);
    expect(d.cards['work.deadline']).toMatchObject({ reps: 3, ok: 1, again: 2 });
  });

  it('ayarları, günlüğü, seriyi ve testleri taşır', () => {
    const d = parseBackup(JSON.stringify(proto));
    expect(d.profile).toEqual({
      ...defaultProfile(), name: 'Hasret', level: 'B1', newPerDay: 12, retention: 0.95, theme: 'light',
      speechRate: 0.8, quizLevel: null, quizCount: 75,
    });
    expect(d.log['2026-06-01']).toEqual({ ...emptyLog(), secs: 300, answers: 10, correct: 8, newStarted: 5 });
    expect(d.streak).toEqual({ last: '2026-06-01', count: 4 });
    expect(d.tests).toEqual([{ t: T, level: 'B1', count: 50, correct: 30, score: 60 }]);
    expect(d.weekly).toEqual([{ t: T, score: 75 }]);
  });

  it('zorlanılan kartları bilinmeyen kelimelere ekler', () => {
    const d = parseBackup(JSON.stringify(proto));
    expect(Object.keys(d.unknown)).toEqual(['work.deadline']);
    expect(d.unknown['work.deadline']).toMatchObject({ wrongCount: 2, correctStreak: 0 });
  });
});
