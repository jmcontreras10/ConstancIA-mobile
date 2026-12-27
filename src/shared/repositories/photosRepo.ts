import { randomUUID } from 'expo-crypto';

import type { LocalDay } from '@/shared/dates/localDay';
import { type Photo, photoSchema, type Pose } from '@/shared/types/photo';

import { getDatabase } from './database';
import { createQueue } from './inOrder';
import { photoFiles } from './photoFiles';

const inOrder = createQueue();

/** Every photo between the two days, both included, from oldest to newest. */
async function between(from: LocalDay, to: LocalDay): Promise<Photo[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ doc: string }>(
    `SELECT doc FROM photos WHERE json_extract(doc, '$.date') BETWEEN ? AND ?
     ORDER BY json_extract(doc, '$.date')`,
    from,
    to,
  );
  return rows.map((row) => JSON.parse(row.doc) as Photo);
}

async function find(date: LocalDay, pose: Pose) {
  return (await between(date, date)).find((photo) => photo.pose === pose);
}

/** The only code that reads and writes the progress photos, and their files. */
export const photosRepo = {
  table: 'photos',
  between,

  /** Where the file is, to show it. */
  uri: (photo: Photo) => photoFiles.uri(photo.fileName),

  /** Saves the photo of a pose on a day, in place of the one it had. */
  save: (date: LocalDay, pose: Pose, uri: string) =>
    inOrder(async () => {
      const current = await find(date, pose);
      const fileName = await photoFiles.add(uri);
      try {
        const valid = photoSchema.parse({
          _id: current?._id ?? randomUUID(),
          date,
          pose,
          fileName,
        });
        const db = await getDatabase();
        await db.runAsync(
          'INSERT INTO photos (id, doc) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET doc = excluded.doc',
          valid._id,
          JSON.stringify(valid),
        );
      } catch (error) {
        photoFiles.remove(fileName);
        throw error;
      }
      // Only once the new one is saved, so a failure never loses the old one.
      if (current) photoFiles.remove(current.fileName);
    }),

  remove: (date: LocalDay, pose: Pose) =>
    inOrder(async () => {
      const current = await find(date, pose);
      if (!current) return;
      const db = await getDatabase();
      await db.runAsync('DELETE FROM photos WHERE id = ?', current._id);
      photoFiles.remove(current.fileName);
    }),
};
