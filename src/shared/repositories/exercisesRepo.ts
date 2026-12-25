import { randomUUID } from 'expo-crypto';

import { findByName } from '@/shared/exercises/exercises';
import { type Exercise, exerciseSchema, type ExerciseValues } from '@/shared/types/exercise';

import { catalogRepo } from './catalogRepo';
import { getDatabase } from './database';
import { createQueue } from './inOrder';

const inOrder = createQueue();

async function all(): Promise<Exercise[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ doc: string }>('SELECT doc FROM exercises');
  return rows.map((row) => JSON.parse(row.doc) as Exercise);
}

/** The only code that reads and writes the exercises the user created. None is ever deleted. */
export const exercisesRepo = {
  table: 'exercises',
  all,

  /**
   * Saves a new exercise, or replaces the values of the one with this id. It fails if another
   * exercise has the same name, because that would split its history.
   */
  save: (values: ExerciseValues, id: string = randomUUID()) =>
    inOrder(async () => {
      const valid = exerciseSchema.parse({ ...values, _id: id });
      if (findByName(valid.name, await catalogRepo.get(), await all(), id))
        throw new Error('Another exercise has this name');

      const db = await getDatabase();
      await db.runAsync(
        'INSERT INTO exercises (id, doc) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET doc = excluded.doc',
        id,
        JSON.stringify(valid),
      );
    }),
};
