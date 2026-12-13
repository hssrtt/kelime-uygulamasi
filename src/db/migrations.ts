import type { IDBPDatabase, IDBPTransaction, StoreNames } from 'idb';
import type { AppDB } from './schema';

type UpgradeTx = IDBPTransaction<AppDB, StoreNames<AppDB>[], 'versionchange'>;

/**
 * Sıralı migration adımları. Adım i, veritabanını (i) sürümünden (i+1) sürümüne taşır.
 * Var olan adımları DEĞİŞTİRMEYİN; yeni bir yapı değişikliği için sona adım ekleyip
 * DB_VERSION'ı artırın. Kullanıcı verisi kaybolmamalıdır (CLAUDE.md, Veri).
 */
export const migrations: ((db: IDBPDatabase<AppDB>, tx: UpgradeTx) => void | Promise<void>)[] = [
  // 0 → 1: ilk yapı
  (db) => {
    db.createObjectStore('meta');
    db.createObjectStore('cards');
    db.createObjectStore('dailyLog');
    db.createObjectStore('unknownWords', { keyPath: 'wordId' });
    db.createObjectStore('tests', { autoIncrement: true });
    db.createObjectStore('weekly', { autoIncrement: true });
    db.createObjectStore('session');
    db.createObjectStore('images', { keyPath: 'wordId' });
  },
];

/**
 * Adımları sırayla çalıştırır. Senkron adımlar aynı görevde çalışır; böylece
 * versionchange işlemi, adımlar arasında kendiliğinden kapanmaz.
 */
export function runMigrations(
  db: IDBPDatabase<AppDB>,
  oldVersion: number,
  newVersion: number,
  tx: UpgradeTx,
): Promise<void> | void {
  let pending: Promise<void> | undefined;
  for (let v = oldVersion; v < newVersion; v++) {
    const step = migrations[v];
    if (!step) throw new Error(`Eksik migration adımı: ${v} → ${v + 1}`);
    if (pending) pending = pending.then(() => step(db, tx));
    else pending = step(db, tx) ?? undefined;
  }
  return pending;
}
