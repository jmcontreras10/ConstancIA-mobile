import { randomUUID } from 'expo-crypto';

import { addDays, type LocalDay } from '@/shared/dates/localDay';
import { type LockedPlan, type Plan, type PlanDraft, planSchema } from '@/shared/types/plan';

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

/** Saves all of them or none, in that order. */
async function save(...plans: Plan[]) {
  const valid = plans.map((plan) => planSchema.parse(plan));
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO plans (id, doc) VALUES ${valid.map(() => '(?, ?)').join(', ')}
      ON CONFLICT (id) DO UPDATE SET doc = excluded.doc`,
    ...valid.flatMap((plan) => [plan._id, JSON.stringify(plan)]),
  );
}

const isActive = (plan: Plan): plan is LockedPlan => plan.status === 'active';

const isNext = ({ status }: Plan) => status === 'draft' || status === 'scheduled';

/** How the active plan is closed. */
export type Closing = { status: 'finished' | 'canceled'; endDate: LocalDay };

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

  /** Starts the next plan, and closes the active one at the same time if it is told how. */
  startNext: (id: string, start: (plan: Plan) => Plan, close?: Closing) =>
    inOrder(async () => {
      const plans = await all();
      const next = plans.find((plan) => plan._id === id);
      if (!next || !isNext(next)) throw new Error('A plan that started cannot start again');
      const active = plans.find(isActive);
      await save(...(active && close ? [{ ...active, ...close }] : []), start(next));
    }),

  /** Saves a new draft, in the place of the next plan if there is one. */
  replaceNext: (draft: PlanDraft) =>
    inOrder(async () => {
      const next = (await all()).find(isNext);
      if (!next) return save(draft);
      const valid = planSchema.parse(draft);
      const db = await getDatabase();
      // One statement, so the old one is never lost without the new one.
      await db.runAsync(
        'UPDATE plans SET id = ?, doc = ? WHERE id = ?',
        valid._id,
        JSON.stringify(valid),
        next._id,
      );
    }),

  /** Closes the active plan. */
  close: (id: string, closing: Closing) =>
    inOrder(async () => {
      const plan = await get(id);
      if (!plan || !isActive(plan)) throw new Error('Only an active plan can be closed');
      await save({ ...plan, ...closing });
    }),

  /** Makes the scheduled plan active once its day comes. The one before it finished the day before. */
  activateDue: (today: LocalDay) =>
    inOrder(async () => {
      const plans = await all();
      const due = plans.find((plan) => plan.status === 'scheduled' && plan.startDate <= today);
      if (due?.status !== 'scheduled') return;
      const active = plans.find(isActive);
      const endDate = addDays(due.startDate, -1);
      await save(...(active ? [{ ...active, status: 'finished' as const, endDate }] : []), {
        ...due,
        status: 'active',
      });
    }),
};
