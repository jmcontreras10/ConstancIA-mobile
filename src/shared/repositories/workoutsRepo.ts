import { randomUUID } from 'expo-crypto';

import { type LocalDay, toLocalDay } from '@/shared/dates/localDay';
import { type Workout, type WorkoutExercise, workoutSchema } from '@/shared/types/workout';

import { getDatabase } from './database';
import { createQueue } from './inOrder';

const inOrder = createQueue();

async function inProgress(): Promise<Workout | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ doc: string }>(
    `SELECT doc FROM workouts WHERE json_extract(doc, '$.status') = 'inProgress'`,
  );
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
type Edit = (workout: Workout) => Workout | null;

async function apply(workout: Workout, edit: Edit) {
  const next = edit(workout);
  if (next) return save(next);
  const db = await getDatabase();
  await db.runAsync('DELETE FROM workouts WHERE id = ?', workout._id);
}

/** The only code that reads and writes the workouts. Only one can be in progress. */
export const workoutsRepo = {
  table: 'workouts',
  inProgress,

  /**
   * Starts a free workout, after closing the one in progress with `close` if there is one. Only a
   * workout of today has a start time: for another day it is not known.
   */
  start: (date: LocalDay, close?: Edit) =>
    inOrder(async () => {
      const now = new Date();
      const current = await inProgress();
      if (current && close) await apply(current, close);
      await save({
        _id: randomUUID(),
        date,
        status: 'inProgress',
        startedAt: date === toLocalDay(now) ? now.toISOString() : undefined,
        planId: null,
        sessionId: null,
        exercises: [],
      });
    }),

  /** Changes the workout in progress, always from its latest version. Null deletes it. */
  change: (edit: Edit) =>
    inOrder(async () => {
      const current = await inProgress();
      if (!current) throw new Error('There is no workout in progress');
      await apply(current, edit);
    }),

  /** What was done of an exercise in the last finished workout that has it. */
  async lastOf(exerciseId: string): Promise<WorkoutExercise | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ done: string }>(
      `SELECT each.value AS done FROM workouts, json_each(workouts.doc, '$.exercises') AS each
       WHERE json_extract(workouts.doc, '$.status') = 'finished'
         AND json_extract(each.value, '$.exerciseId') = ?
       ORDER BY json_extract(workouts.doc, '$.date') DESC,
         json_extract(workouts.doc, '$.startedAt') DESC, workouts.rowid DESC
       LIMIT 1`,
      exerciseId,
    );
    return row ? (JSON.parse(row.done) as WorkoutExercise) : null;
  },
};
