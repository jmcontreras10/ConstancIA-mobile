import { getDatabase } from './database';
import { measurementsRepo } from './measurementsRepo';

const monday = '2026-11-30';
const tuesday = '2026-12-01';
const waist = (value: number, unit: 'cm' | 'in' = 'cm') => ({
  type: 'waist' as const,
  size: { value, unit },
});

beforeEach(async () => {
  await (await getDatabase()).execAsync('DELETE FROM measurements');
});

test('keeps each value as entered, and both sides apart', async () => {
  const calf = { type: 'calf' as const, size: { value: 38, unit: 'cm' as const } };
  await measurementsRepo.update(tuesday, [
    waist(33, 'in'),
    { ...calf, side: 'right' },
    { ...calf, side: 'left', size: { value: 37.5, unit: 'cm' } },
  ]);
  expect(await measurementsRepo.get(tuesday)).toEqual({
    _id: expect.any(String),
    date: tuesday,
    values: [
      waist(33, 'in'),
      { ...calf, side: 'right' },
      { ...calf, side: 'left', size: { value: 37.5, unit: 'cm' } },
    ],
  });
});

test('changes only what is given, and an emptied day is not kept', async () => {
  await measurementsRepo.update(tuesday, [waist(84)]);
  const before = await measurementsRepo.get(tuesday);
  await Promise.all([
    measurementsRepo.update(tuesday, [{ type: 'neck', size: { value: 38, unit: 'cm' } }]),
    measurementsRepo.update(tuesday, [waist(83)]),
  ]);
  const after = await measurementsRepo.get(tuesday);
  expect(after?._id).toBe(before?._id);
  expect(after?.values).toHaveLength(2);
  expect(after?.values).toContainEqual(waist(83));

  await measurementsRepo.update(tuesday, [{ type: 'neck' }]);
  expect((await measurementsRepo.get(tuesday))?.values).toEqual([waist(83)]);
  await measurementsRepo.update(tuesday, [{ type: 'waist' }]);
  expect(await measurementsRepo.get(tuesday)).toBeNull();
  await measurementsRepo.update(tuesday, [{ type: 'waist' }]);
  expect(await measurementsRepo.get(tuesday)).toBeNull();
});

test('reads a range in order, and the last unit of each measurement', async () => {
  await measurementsRepo.update(tuesday, [waist(33, 'in')]);
  await measurementsRepo.update(monday, [
    waist(84),
    { type: 'neck', size: { value: 38, unit: 'cm' } },
  ]);
  const days = await measurementsRepo.between(monday, tuesday);
  expect(days.map(({ date }) => date)).toEqual([monday, tuesday]);
  expect(await measurementsRepo.between(tuesday, tuesday)).toHaveLength(1);
  expect(await measurementsRepo.lastUnits()).toEqual({ waist: 'in', neck: 'cm' });
});

test('never saves something invalid', async () => {
  const size = { value: 38, unit: 'cm' as const };
  await expect(measurementsRepo.update(tuesday, [waist(5)])).rejects.toThrow();
  await expect(measurementsRepo.update(tuesday, [{ type: 'calf', size }])).rejects.toThrow();
  await expect(
    measurementsRepo.update(tuesday, [{ type: 'neck', side: 'left', size }]),
  ).rejects.toThrow();
  await expect(measurementsRepo.update('2999-01-01', [waist(84)])).rejects.toThrow();
  expect(await measurementsRepo.get(tuesday)).toBeNull();
});
