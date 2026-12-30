import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * The steps that take the database from empty to its current shape, in order. Each phone
 * runs only the ones it is missing. Never edit or remove a published step: add another
 * one, which can also rewrite the documents already saved.
 */
export type Migration = (db: SQLiteDatabase) => Promise<void>;

export const migrations: Migration[] = [
  (db) => db.execAsync('CREATE TABLE profile (id TEXT PRIMARY KEY NOT NULL, doc TEXT NOT NULL)'),
  (db) =>
    db.execAsync(`
      CREATE TABLE dailyLogs (id TEXT PRIMARY KEY NOT NULL, doc TEXT NOT NULL);
      CREATE UNIQUE INDEX dailyLogsByDate ON dailyLogs (json_extract(doc, '$.date'));
    `),
  (db) => db.execAsync('CREATE TABLE exercises (id TEXT PRIMARY KEY NOT NULL, doc TEXT NOT NULL)'),
  (db) => db.execAsync('CREATE TABLE catalog (id TEXT PRIMARY KEY NOT NULL, doc TEXT NOT NULL)'),
  // The index makes sure that only one workout can be in progress.
  (db) =>
    db.execAsync(`
      CREATE TABLE workouts (id TEXT PRIMARY KEY NOT NULL, doc TEXT NOT NULL);
      CREATE UNIQUE INDEX workoutInProgress ON workouts (json_extract(doc, '$.status'))
        WHERE json_extract(doc, '$.status') = 'inProgress';
    `),
  // One index for the only active plan, and another for the only next one.
  (db) =>
    db.execAsync(`
      CREATE TABLE plans (id TEXT PRIMARY KEY NOT NULL, doc TEXT NOT NULL);
      CREATE UNIQUE INDEX activePlan ON plans (json_extract(doc, '$.status'))
        WHERE json_extract(doc, '$.status') = 'active';
      CREATE UNIQUE INDEX nextPlan ON plans (json_extract(doc, '$.status') IN ('draft', 'scheduled'))
        WHERE json_extract(doc, '$.status') IN ('draft', 'scheduled');
    `),
  (db) =>
    db.execAsync(`
      CREATE TABLE measurements (id TEXT PRIMARY KEY NOT NULL, doc TEXT NOT NULL);
      CREATE UNIQUE INDEX measurementsByDate ON measurements (json_extract(doc, '$.date'));
    `),
  (db) =>
    db.execAsync(`
      CREATE TABLE photos (id TEXT PRIMARY KEY NOT NULL, doc TEXT NOT NULL);
      CREATE UNIQUE INDEX photosByDateAndPose
        ON photos (json_extract(doc, '$.date'), json_extract(doc, '$.pose'));
    `),
];

/** The version is saved with each step, so a failed step is undone and tried again next time. */
export async function migrate(db: SQLiteDatabase, steps = migrations) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');

  for (let version = row?.user_version ?? 0; version < steps.length; version++) {
    await db.withTransactionAsync(async () => {
      await steps[version](db);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
