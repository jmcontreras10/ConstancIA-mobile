import { randomUUID } from 'expo-crypto';

import type { LocalDay } from '@/shared/dates/localDay';
import { type DailyLog, dailyLogSchema } from '@/shared/types/dailyLog';
import type { Weight } from '@/shared/types/quantity';

import { getDatabase } from './database';
import { createQueue } from './inOrder';

/** What to change in a day. A value set to undefined is removed. */
export type DailyLogChanges = Partial<Omit<DailyLog, '_id' | 'date'>>;

const inOrder = createQueue();

async function get(date: LocalDay): Promise<DailyLog | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ doc: string }>(
    `SELECT doc FROM dailyLogs WHERE json_extract(doc, '$.date') = ?`,
    date,
  );
  return row ? (JSON.parse(row.doc) as DailyLog) : null;
}

/** The only code that reads and writes the daily entries. There is one document per day. */
export const dailyLogsRepo = {
  table: 'dailyLogs',
  get,

  /** Every day with something saved between the two, both included, from oldest to newest. */
  async between(from: LocalDay, to: LocalDay): Promise<DailyLog[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ doc: string }>(
      `SELECT doc FROM dailyLogs WHERE json_extract(doc, '$.date') BETWEEN ? AND ?
       ORDER BY json_extract(doc, '$.date')`,
      from,
      to,
    );
    return rows.map((row) => JSON.parse(row.doc) as DailyLog);
  },

  /** The weight of the most recent day that has one. */
  async lastWeight(): Promise<Weight | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ weight: string }>(
      `SELECT json_extract(doc, '$.weight') AS weight FROM dailyLogs
       WHERE json_extract(doc, '$.weight') IS NOT NULL
       ORDER BY json_extract(doc, '$.date') DESC LIMIT 1`,
    );
    return row ? (JSON.parse(row.weight) as Weight) : null;
  },

  /** Changes only the given values of that day, and leaves the rest as they were. */
  update: (date: LocalDay, changes: DailyLogChanges) =>
    inOrder(async () => {
      const current = (await get(date)) ?? { _id: randomUUID(), date };
      const valid = dailyLogSchema.parse({ ...current, ...changes });
      const { _id, date: _date, ...values } = valid;
      const db = await getDatabase();

      // A day with nothing left is not kept as an empty document.
      if (Object.values(values).every((value) => value === undefined)) {
        await db.runAsync('DELETE FROM dailyLogs WHERE id = ?', _id);
        return;
      }
      await db.runAsync(
        'INSERT INTO dailyLogs (id, doc) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET doc = excluded.doc',
        _id,
        JSON.stringify(valid),
      );
    }),
};
