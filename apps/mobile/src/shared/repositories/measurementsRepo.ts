import { randomUUID } from 'expo-crypto';

import type { LocalDay } from '@/shared/dates/localDay';
import {
  type Measurement,
  type MeasurementDay,
  measurementDaySchema,
  type MeasurementType,
} from '@/shared/types/measurement';
import type { Length } from '@/shared/types/quantity';

import { getDatabase } from './database';
import { createQueue } from './inOrder';

/** A value to save on a day. Without a size, it is removed. */
export type MeasurementChange = Omit<Measurement, 'size'> & { size?: Length };

const inOrder = createQueue();

async function get(date: LocalDay): Promise<MeasurementDay | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ doc: string }>(
    `SELECT doc FROM measurements WHERE json_extract(doc, '$.date') = ?`,
    date,
  );
  return row ? (JSON.parse(row.doc) as MeasurementDay) : null;
}

/** The only code that reads and writes the body measurements. There is one document per day. */
export const measurementsRepo = {
  table: 'measurements',
  get,

  /** Every day measured between the two, both included, from oldest to newest. */
  async between(from: LocalDay, to: LocalDay): Promise<MeasurementDay[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ doc: string }>(
      `SELECT doc FROM measurements WHERE json_extract(doc, '$.date') BETWEEN ? AND ?
       ORDER BY json_extract(doc, '$.date')`,
      from,
      to,
    );
    return rows.map((row) => JSON.parse(row.doc) as MeasurementDay);
  },

  /** The unit last used for each measurement. */
  async lastUnits(): Promise<Partial<Record<MeasurementType, Length['unit']>>> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ type: MeasurementType; unit: Length['unit'] }>(
      `SELECT json_extract(value, '$.type') AS type, json_extract(value, '$.size.unit') AS unit
       FROM measurements, json_each(doc, '$.values') ORDER BY json_extract(doc, '$.date')`,
    );
    // The newest ones come last, so they win.
    return Object.fromEntries(rows.map(({ type, unit }) => [type, unit]));
  },

  /** Changes only the given values of that day, and leaves the rest as they were. */
  update: (date: LocalDay, changes: MeasurementChange[]) =>
    inOrder(async () => {
      const current = await get(date);
      const others = (current?.values ?? []).filter(
        ({ type, side }) => !changes.some((each) => each.type === type && each.side === side),
      );
      const values = [...others, ...changes.filter(({ size }) => size)];
      const db = await getDatabase();

      // A day with nothing left is not kept as an empty document.
      if (values.length === 0) {
        if (current) await db.runAsync('DELETE FROM measurements WHERE id = ?', current._id);
        return;
      }
      const valid = measurementDaySchema.parse({ _id: current?._id ?? randomUUID(), date, values });
      await db.runAsync(
        'INSERT INTO measurements (id, doc) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET doc = excluded.doc',
        valid._id,
        JSON.stringify(valid),
      );
    }),
};
