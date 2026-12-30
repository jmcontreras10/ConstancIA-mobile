import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { migrate } from './migrations';

let opening: Promise<SQLiteDatabase> | null = null;

async function open() {
  const db = await openDatabaseAsync('constancia.db', { enableChangeListener: true });
  await migrate(db);
  return db;
}

/** The database, opened and up to date. It is opened once, and again only if that failed. */
export function getDatabase(): Promise<SQLiteDatabase> {
  opening ??= open().catch((error: unknown) => {
    opening = null;
    throw error;
  });
  return opening;
}
