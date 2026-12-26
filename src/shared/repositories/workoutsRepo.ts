import { randomUUID } from 'expo-crypto';

import { type LocalDay, toLocalDay } from '@/shared/dates/localDay';
import { type Workout, type WorkoutExercise, workoutSchema } from '@/shared/types/workout';

import { getDatabase } from './database';
import { createQueue } from './inOrder';

const inOrder = createQueue();

/** From the newest day to the oldest. */
const newestFirst = `ORDER BY json_extract(workouts.doc, '$.date') DESC,
  json_extract(workouts.doc, '$.startedAt') DESC, workouts.rowid DESC`;

async function inProgress(): Promise<Workout | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ doc: string }>(
    `SELECT doc FROM workouts WHERE json_extract(doc, '$.status') = 'inProgress'`,
  );
  return row ? (JSON.parse(row.doc) as Workout) : null;
}

async function get(id: string): Promise<Workout | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ doc: string }>('SELECT doc FROM workouts WHERE id = ?', id);
  return row ? (JSON.parse(row.doc) as Workout) : null;
}

async function save(workout: Workout) {
  const valid = workoutSchema.parse(workout);
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO workouts (id, doc) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET doc = excluded.doc',
    valid._id,
    JSON.stringify(valid),
  );
}

/** What a workout becomes, or null to delete it. */
export type Edit = (workout: Workout) => Workout | null;

async function apply(workout: Workout, edit: Edit) {
  const next = edit(workout);
  if (next) return save(next);
  const db = await getDatabase();
  await db.runAsync('DELETE FROM workouts WHERE id = ?', workout._id);
}

/** What was done of an exercise in one workout. */
export type PastExercise = { workoutId: string; date: LocalDay; done: WorkoutExercise };

async function historyOf(exerciseId: string, limit = -1): Promise<PastExercise[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ id: string; date: LocalDay; done: string }>(
    `SELECT workouts.id, json_extract(workouts.doc, '$.date') AS date, each.value AS done
     FROM workouts, json_each(workouts.doc, '$.exercises') AS each
     WHERE json_extract(workouts.doc, '$.status') = 'finished'
       AND json_extract(each.value, '$.exerciseId') = ?
     ${newestFirst} LIMIT ?`,
    exerciseId,
    limit,
  );
  return rows.map(({ id, date, done }) => ({
    workoutId: id,
    date,
    done: JSON.parse(done) as WorkoutExercise,
  }));
}

/** The only code that reads and writes the workouts. Only one can be in progress. */
export const workoutsRepo = {
  table: 'workouts',
  inProgress,
  get,
  /** Every finished workout that has an exercise, from the newest to the oldest. */
  historyOf,

  /** Every finished workout, from the newest to the oldest. */
  async finished(): Promise<Workout[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ doc: string }>(
      `SELECT doc FROM workouts WHERE json_extract(doc, '$.status') = 'finished' ${newestFirst}`,
    );
    return rows.map(({ doc }) => JSON.parse(doc) as Workout);
  },

  /**
   * Starts a workout, free or from a session of a plan, after closing the one in progress with `close` if there is one. Only a
   * workout of today has a start time: for another day it is not known.
   */
  start: (date: LocalDay, close?: Edit, session?: { planId: string; sessionId: string }) =>
    inOrder(async () => {
      const now = new Date();
      const current = await inProgress();
      if (current && close) await apply(current, close);
      await save({
        _id: randomUUID(),
        date,
        status: 'inProgress',
        startedAt: date === toLocalDay(now) ? now.toISOString() : undefined,
        planId: session?.planId ?? null,
        sessionId: session?.sessionId ?? null,
        exercises: [],
      });
    }),

  /** The last day each session of a plan was done, by its id. */
  async lastBySession(): Promise<Record<string, LocalDay>> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ session: string; date: LocalDay }>(
      `SELECT json_extract(doc, '$.sessionId') AS session, MAX(json_extract(doc, '$.date')) AS date
       FROM workouts
       WHERE json_extract(doc, '$.status') = 'finished'
         AND json_extract(doc, '$.sessionId') IS NOT NULL
       GROUP BY session`,
    );
    return Object.fromEntries(rows.map(({ session, date }) => [session, date]));
  },

  /** Changes the workout in progress, always from its latest version. Null deletes it. */
  change: (edit: Edit) =>
    inOrder(async () => {
      const current = await inProgress();
      if (!current) throw new Error('There is no workout in progress');
      await apply(current, edit);
    }),

  /** Corrects a finished workout, always from its latest version. Null deletes it. */
  correct: (id: string, edit: Edit) =>
    inOrder(async () => {
      const current = await get(id);
      if (current?.status !== 'finished')
        throw new Error('There is no finished workout to correct');
      await apply(current, edit);
    }),

  /** What was done of an exercise in the last finished workout that has it. */
  async lastOf(exerciseId: string): Promise<WorkoutExercise | null> {
    const [last] = await historyOf(exerciseId, 1);
    return last?.done ?? null;
  },
};
