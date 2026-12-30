import type { Plan } from '@/shared/types/plan';

import { getDatabase } from './database';
import { plansRepo } from './plansRepo';
import { workoutsRepo } from './workoutsRepo';

const lock = (plan: Plan, status: 'active' | 'scheduled', startDate = '2027-01-04'): Plan => ({
  _id: plan._id,
  status,
  name: 'Strength',
  startDate,
  estimatedEndDate: '2027-03-28',
  endDate: null,
  sessions: [
    {
      _id: '5b1c2f0e-6c0b-4c39-9c83-0d8f2b1f7a11',
      name: 'Push',
      exercises: [{ exerciseId: 'bench-press', method: 'classic', sets: 4, reps: 10 }],
    },
  ],
});

beforeEach(async () => {
  await (await getDatabase()).execAsync('DELETE FROM plans; DELETE FROM workouts');
});

test('there is only one draft', async () => {
  const ids = await Promise.all([plansRepo.draft(), plansRepo.draft()]);
  expect(ids[0]).toBe(ids[1]);
  expect(await plansRepo.all()).toHaveLength(1);
});

test('a scheduled plan is the next one, and becomes active on its day', async () => {
  const id = await plansRepo.draft();
  await plansRepo.changeNext(id, (plan) => lock(plan, 'scheduled'));
  await expect(plansRepo.draft()).rejects.toThrow();

  await plansRepo.activateDue('2027-01-03');
  expect(await plansRepo.get(id)).toMatchObject({ status: 'scheduled' });
  await plansRepo.activateDue('2027-01-04');
  expect(await plansRepo.get(id)).toMatchObject({ status: 'active' });
});

test('an active plan never changes, and there are never two', async () => {
  const first = await plansRepo.draft();
  await plansRepo.changeNext(first, (plan) => lock(plan, 'active'));
  const active = await plansRepo.get(first);
  await expect(plansRepo.changeNext(first, () => null)).rejects.toThrow();

  const second = await plansRepo.draft();
  await expect(plansRepo.changeNext(second, (plan) => lock(plan, 'active'))).rejects.toThrow();
  expect(await plansRepo.get(first)).toEqual(active);
  expect(await plansRepo.get(second)).toMatchObject({ status: 'draft' });
});

test('a scheduled plan closes the active one, on the day before it starts', async () => {
  const first = await plansRepo.draft();
  await plansRepo.changeNext(first, (plan) => lock(plan, 'active'));
  const second = await plansRepo.draft();
  await plansRepo.startNext(second, (plan) => lock(plan, 'scheduled', '2027-02-01'));

  await plansRepo.activateDue('2027-01-31');
  expect(await plansRepo.get(first)).toMatchObject({ status: 'active', endDate: null });
  // Even if the app is opened days later.
  await plansRepo.activateDue('2027-02-05');
  expect(await plansRepo.get(first)).toMatchObject({ status: 'finished', endDate: '2027-01-31' });
  expect(await plansRepo.get(second)).toMatchObject({ status: 'active' });
});

test('starting a plan closes the active one, or changes nothing if it fails', async () => {
  const first = await plansRepo.draft();
  await plansRepo.changeNext(first, (plan) => lock(plan, 'active'));
  const second = await plansRepo.draft();
  const close = { status: 'canceled', endDate: '2027-01-10' } as const;
  const start = (plan: Plan) => lock(plan, 'active', '2027-01-10');

  await expect(plansRepo.startNext(second, start)).rejects.toThrow();
  const invalid = (plan: Plan) => ({ ...start(plan), sessions: [] }) as Plan;
  await expect(plansRepo.startNext(second, invalid, close)).rejects.toThrow();
  expect(await plansRepo.get(first)).toMatchObject({ status: 'active' });

  await plansRepo.startNext(second, start, close);
  expect(await plansRepo.get(first)).toMatchObject(close);
  expect(await plansRepo.get(second)).toMatchObject({ status: 'active' });
});

test('a free workout does not change the active plan', async () => {
  const id = await plansRepo.draft();
  await plansRepo.changeNext(id, (plan) => lock(plan, 'active'));
  const before = await plansRepo.all();

  await workoutsRepo.start('2026-01-05');
  await workoutsRepo.change((workout) => ({
    ...workout,
    status: 'finished',
    exercises: [{ exerciseId: 'bench-press', perSide: false, sets: [{ reps: 10 }] }],
  }));
  expect(await plansRepo.all()).toEqual(before);
});

test('rejects a plan that is not valid', async () => {
  const id = await plansRepo.draft();
  const wrong: ((plan: Plan) => Plan)[] = [
    (plan) => ({ ...lock(plan, 'active'), estimatedEndDate: '2027-01-03' }) as Plan,
    (plan) => ({ ...lock(plan, 'active'), sessions: [] }) as Plan,
    (plan) => ({ ...lock(plan, 'active'), endDate: '2027-01-05' }) as Plan,
  ];
  for (const edit of wrong) await expect(plansRepo.changeNext(id, edit)).rejects.toThrow();
  expect(await plansRepo.get(id)).toMatchObject({ status: 'draft' });
});

test('closes only the active plan', async () => {
  const id = await plansRepo.draft();
  const closing = { status: 'finished', endDate: '2027-03-15' } as const;
  await expect(plansRepo.close(id, closing)).rejects.toThrow();
  await plansRepo.changeNext(id, (plan) => lock(plan, 'active'));
  await plansRepo.close(id, closing);
  expect(await plansRepo.get(id)).toMatchObject(closing);
  await expect(plansRepo.close(id, closing)).rejects.toThrow();
});

test('a new draft takes the place of the next plan, and never of the active one', async () => {
  const active = await plansRepo.draft();
  await plansRepo.changeNext(active, (plan) => lock(plan, 'active'));
  const draft = (_id: string) => ({ _id, status: 'draft' as const, sessions: [] });
  const first = '5b1c2f0e-6c0b-4c39-9c83-0d8f2b1f7a21';
  const second = '5b1c2f0e-6c0b-4c39-9c83-0d8f2b1f7a22';
  await plansRepo.replaceNext(draft(first));
  await plansRepo.replaceNext(draft(second));
  expect((await plansRepo.all()).map(({ _id }) => _id)).toEqual([active, second]);
});

test('a range of calories needs at least one end, in order', async () => {
  const id = await plansRepo.draft();
  const save = (kcal: { min?: number; max?: number }) =>
    plansRepo.changeNext(id, (plan) => ({ ...plan, goals: { kcal } }));
  await save({ max: 2300 });
  expect(await plansRepo.get(id)).toMatchObject({ goals: { kcal: { max: 2300 } } });
  await expect(save({})).rejects.toThrow();
  await expect(save({ min: 2300, max: 2000 })).rejects.toThrow();
});
