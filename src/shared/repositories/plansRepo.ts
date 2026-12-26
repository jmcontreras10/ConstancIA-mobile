import { randomUUID } from 'expo-crypto';

import type { LocalDay } from '@/shared/dates/localDay';
import { type Plan, planSchema } from '@/shared/types/plan';

import { getDatabase } from './database';
import { createQueue } from './inOrder';

const inOrder = createQueue();

async function all(): Promise<Plan[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ doc: string }>('SELECT doc FROM plans ORDER BY rowid');
  return rows.map(({ doc }) => JSON.parse(doc) as Plan);
}

async function get(id: string): Promise<Plan | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ doc: string }>('SELECT doc FROM plans WHERE id = ?', id);
  return row ? (JSON.parse(row.doc) as Plan) : null;
}

async function save(plan: Plan) {
  const valid = planSchema.parse(plan);
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO plans (id, doc) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET doc = excluded.doc',
    valid._id,
    JSON.stringify(valid),
  );
}

const isNext = ({ status }: Plan) => status === 'draft' || status === 'scheduled';

/** The only code that reads and writes the plans. Only one can be active, and only one next. */
export const plansRepo = {
  table: 'plans',
  all,
  get,

  /** Starts a draft, or finds the one there is. Returns its id. */
  draft: () =>
    inOrder(async () => {
      const next = (await all()).find(isNext);
      if (next?.status === 'scheduled') throw new Error('There is already a scheduled plan');
      if (next) return next._id;
      const _id = randomUUID();
      await save({ _id, status: 'draft', sessions: [] });
      return _id;
    }),

  /** Changes the next plan, always from its latest version. Null deletes it. */
  changeNext: (id: string, edit: (plan: Plan) => Plan | null) =>
    inOrder(async () => {
      const current = await get(id);
      if (!current || !isNext(current)) throw new Error('A plan that started cannot change');
      const changed = edit(current);
      if (changed) return save(changed);
      const db = await getDatabase();
      await db.runAsync('DELETE FROM plans WHERE id = ?', id);
    }),

  /** Makes the scheduled plan active once its day comes, unless another one still is. */
  activateDue: (today: LocalDay) =>
    inOrder(async () => {
      const plans = await all();
      if (plans.some(({ status }) => status === 'active')) return;
      for (const plan of plans) {
        if (plan.status === 'scheduled' && plan.startDate <= today) {
          await save({ ...plan, status: 'active' });
        }
      }
    }),
};
