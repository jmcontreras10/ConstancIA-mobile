/* global jest */
/**
 * expo-sqlite for the tests: the same functions the app uses, over the real SQLite engine
 * that comes with Node. Files live in memory, and closing one keeps its data, so a test can
 * close the app and open it again.
 */
const { DatabaseSync } = require('node:sqlite');

const files = new Map();
const listeners = new Set();

function connect(file, { enableChangeListener = false } = {}) {
  const run = async (sql, params) => {
    const result = file.prepare(sql).run(...params);
    const table = /^\s*(?:INSERT INTO|UPDATE|DELETE FROM)\s+(\w+)/i.exec(sql)?.[1];
    if (enableChangeListener && table && result.changes > 0) {
      for (const listener of listeners) listener({ tableName: table });
    }
    return result;
  };

  return {
    execAsync: async (sql) => file.exec(sql),
    runAsync: (sql, ...params) => run(sql, params),
    getFirstAsync: async (sql, ...params) => file.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql, ...params) => file.prepare(sql).all(...params),
    withTransactionAsync: async (task) => {
      file.exec('BEGIN');
      try {
        await task();
        file.exec('COMMIT');
      } catch (error) {
        file.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

module.exports = {
  openDatabaseAsync: jest.fn(async (name, options) => {
    if (!files.has(name)) files.set(name, new DatabaseSync(':memory:'));
    return connect(files.get(name), options);
  }),
  addDatabaseChangeListener: (listener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  },
  /** Only for tests: as if the app had just been installed. */
  deleteAllFiles: () => files.clear(),
};
