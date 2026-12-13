import { openDB, type IDBPDatabase } from 'idb';
import { runMigrations } from './migrations';
import { DB_NAME, DB_VERSION, type AppDB } from './schema';

export type AppDatabase = IDBPDatabase<AppDB>;

export async function openAppDB(name = DB_NAME): Promise<AppDatabase> {
  const db: AppDatabase = await openDB<AppDB>(name, DB_VERSION, {
    upgrade(upgradeDb, oldVersion, newVersion, tx) {
      void runMigrations(upgradeDb, oldVersion, newVersion ?? DB_VERSION, tx);
    },
    blocking() {
      // Başka sekmede daha yeni sürüm açılıyor: bağlantıyı bırak ki yükseltme takılmasın.
      db.close();
    },
  });
  return db;
}

/**
 * Tarayıcıdan verinin kalıcı tutulmasını ister (iOS Safari'nin site verisini silmesine karşı).
 * Sonuç bilgi amaçlıdır; reddedilirse yedekleme hatırlatması daha önemli hâle gelir.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
