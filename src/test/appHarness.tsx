import 'fake-indexeddb/auto';
import { render } from '@testing-library/react';
import { App } from '../App';
import { openAppDB } from '../db/db';
import { saveProfile } from '../db/repository';
import { defaultProfile, type Profile } from '../db/schema';

export function installBrowserStubs() {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
}

let n = 0;
export const uniqueDbName = (prefix = 'h') => `${prefix}-${++n}-${Math.random()}`;

/** Adı kayıtlı bir kullanıcıyla veritabanını hazırlar; ek kurulum için db'yi verir. */
export async function seed(name: string, profile: Partial<Profile> = {}, extra?: (db: Awaited<ReturnType<typeof openAppDB>>) => Promise<void>) {
  const db = await openAppDB(name);
  await saveProfile(db, { ...defaultProfile(), name: 'Hasret', ...profile });
  if (extra) await extra(db);
  db.close();
}

export const mountApp = (name: string) => render(<App openDB={() => openAppDB(name)} />);
