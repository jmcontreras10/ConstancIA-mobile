import { randomUUID } from 'expo-crypto';

import { type Profile, profileSchema } from '@/shared/types/profile';

import { getDatabase } from './database';

export type NewProfile = Omit<Profile, '_id'>;

// Writes wait for the one before, so two quick changes never overwrite each other.
let lastWrite: Promise<unknown> = Promise.resolve();

function inOrder<T>(write: () => Promise<T>): Promise<T> {
  const result = lastWrite.then(write);
  lastWrite = result.catch(() => {});
  return result;
}

async function get(): Promise<Profile | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ doc: string }>('SELECT doc FROM profile');
  return row ? (JSON.parse(row.doc) as Profile) : null;
}

async function save(profile: Profile) {
  const valid = profileSchema.parse(profile);
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO profile (id, doc) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET doc = excluded.doc',
    valid._id,
    JSON.stringify(valid),
  );
}

/** The only code that reads and writes the profile. There is a single one on each phone. */
export const profileRepo = {
  table: 'profile',
  get,

  create: (profile: NewProfile) =>
    inOrder(async () => {
      if (await get()) throw new Error('There is already a profile');
      await save({ ...profile, _id: randomUUID() });
    }),

  update: (changes: Partial<NewProfile>) =>
    inOrder(async () => {
      const current = await get();
      if (!current) throw new Error('There is no profile to update');
      await save({ ...current, ...changes });
    }),
};
