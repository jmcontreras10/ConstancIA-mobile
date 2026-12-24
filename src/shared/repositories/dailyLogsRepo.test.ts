import { dailyLogsRepo } from './dailyLogsRepo';
import { getDatabase } from './database';

const count = async () =>
  (await (await getDatabase()).getAllAsync('SELECT id FROM dailyLogs')).length;

beforeEach(async () => {
  await (await getDatabase()).execAsync('DELETE FROM dailyLogs');
});

test('keeps one document per day, even with two changes at once', async () => {
  await Promise.all([
    dailyLogsRepo.update('2026-12-01', { steps: 9000 }),
    dailyLogsRepo.update('2026-12-01', { sleepMinutes: 440 }),
    dailyLogsRepo.update('2026-12-02', { steps: 100 }),
  ]);

  expect(await count()).toBe(2);
  expect(await dailyLogsRepo.get('2026-12-01')).toEqual({
    _id: expect.any(String),
    date: '2026-12-01',
    steps: 9000,
    sleepMinutes: 440,
  });
});

test('removing the last value of a day removes the document', async () => {
  await dailyLogsRepo.update('2026-12-01', { steps: 9000, sleepMinutes: 440 });

  await dailyLogsRepo.update('2026-12-01', { steps: undefined });
  expect(await dailyLogsRepo.get('2026-12-01')).not.toHaveProperty('steps');

  await dailyLogsRepo.update('2026-12-01', { sleepMinutes: undefined });
  expect(await dailyLogsRepo.get('2026-12-01')).toBeNull();
  expect(await count()).toBe(0);
});

test('the last weight is the one of the most recent day', async () => {
  expect(await dailyLogsRepo.lastWeight()).toBeNull();

  await dailyLogsRepo.update('2026-12-02', { weight: { value: 165, unit: 'lb' } });
  await dailyLogsRepo.update('2026-12-01', { weight: { value: 74, unit: 'kg' } });
  await dailyLogsRepo.update('2026-12-03', { steps: 10 });

  expect(await dailyLogsRepo.lastWeight()).toEqual({ value: 165, unit: 'lb' });
});

test('never saves a day in the future or a value out of range', async () => {
  await expect(dailyLogsRepo.update('2999-01-01', { steps: 1 })).rejects.toThrow();
  await expect(dailyLogsRepo.update('2026-12-01', { steps: -1 })).rejects.toThrow();
  await expect(dailyLogsRepo.update('2026-12-01', { nutrition: {} })).rejects.toThrow();
  expect(await count()).toBe(0);
});
