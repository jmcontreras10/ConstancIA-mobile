import { addDays, toLocalDay } from '@/shared/dates/localDay';
import type { WorkoutExercise } from '@/shared/types/workout';

import { getDatabase } from './database';
import { workoutsRepo } from './workoutsRepo';

const today = toLocalDay(new Date());
const row = (reps: number): WorkoutExercise => ({
  exerciseId: 'dumbbell-row',
  perSide: true,
  sets: [{ reps }],
});

async function saveFinished(day: string, exercises: WorkoutExercise[]) {
  await workoutsRepo.start(day);
  await workoutsRepo.change((workout) => ({ ...workout, status: 'finished', exercises }));
}

beforeEach(async () => {
  await (await getDatabase()).execAsync('DELETE FROM workouts');
});

test('a workout of today has a start time, and one of an earlier day does not', async () => {
  await workoutsRepo.start(today);
  expect(await workoutsRepo.inProgress()).toEqual({
    _id: expect.any(String),
    date: today,
    status: 'inProgress',
    startedAt: expect.stringMatching(/Z$/),
    planId: null,
    sessionId: null,
    exercises: [],
  });
  await workoutsRepo.change(() => null);
  expect(await workoutsRepo.inProgress()).toBeNull();

  await workoutsRepo.start(addDays(today, -1));
  expect(await workoutsRepo.inProgress()).not.toHaveProperty('startedAt');
});

test('only one can be in progress', async () => {
  await workoutsRepo.start(today);
  const first = await workoutsRepo.inProgress();
  await expect(workoutsRepo.start(today)).rejects.toThrow();
  expect(await workoutsRepo.inProgress()).toEqual(first);
});

test('two quick changes are both kept', async () => {
  await workoutsRepo.start(today);
  const add = (exercise: WorkoutExercise) =>
    workoutsRepo.change((workout) => ({
      ...workout,
      exercises: [...workout.exercises, exercise],
    }));
  await Promise.all([add(row(8)), add({ ...row(5), exerciseId: 'squat' })]);
  expect((await workoutsRepo.inProgress())?.exercises).toHaveLength(2);
});

test('rejects what is not valid and keeps what was saved', async () => {
  await workoutsRepo.start(today);
  const before = await workoutsRepo.inProgress();
  const save = (changes: object) => workoutsRepo.change((workout) => ({ ...workout, ...changes }));

  await expect(save({ exercises: [row(8), row(9)] })).rejects.toThrow();
  await expect(save({ exercises: [row(0)] })).rejects.toThrow();
  await expect(save({ date: addDays(today, 1) })).rejects.toThrow();
  await expect(save({ status: 'finished' })).rejects.toThrow();
  expect(await workoutsRepo.inProgress()).toEqual(before);
});

test('finds what was done the last time, by the day of the workout', async () => {
  expect(await workoutsRepo.lastOf('dumbbell-row')).toBeNull();
  await saveFinished(addDays(today, -1), [row(10)]);
  await saveFinished(addDays(today, -9), [row(6)]);
  await workoutsRepo.start(today);
  await workoutsRepo.change((workout) => ({ ...workout, exercises: [row(3)] }));

  expect(await workoutsRepo.lastOf('dumbbell-row')).toEqual(row(10));
  expect(await workoutsRepo.lastOf('squat')).toBeNull();
});

test('lists what is finished from the newest to the oldest, and what was done of an exercise', async () => {
  await saveFinished(addDays(today, -9), [row(6)]);
  await saveFinished(today, [row(10)]);
  await saveFinished(addDays(today, -1), [{ ...row(5), exerciseId: 'squat' }]);
  await workoutsRepo.start(today);

  const days = (await workoutsRepo.finished()).map(({ date }) => date);
  expect(days).toEqual([today, addDays(today, -1), addDays(today, -9)]);
  expect(await workoutsRepo.historyOf('dumbbell-row')).toEqual([
    { workoutId: expect.any(String), date: today, done: row(10) },
    { workoutId: expect.any(String), date: addDays(today, -9), done: row(6) },
  ]);
});

test('corrects and deletes a finished workout, and never the one in progress', async () => {
  await saveFinished(today, [row(10)]);
  const [{ _id: id }] = await workoutsRepo.finished();
  await workoutsRepo.correct(id, (workout) => ({ ...workout, exercises: [row(9)] }));
  expect((await workoutsRepo.get(id))?.exercises).toEqual([row(9)]);
  await expect(
    workoutsRepo.correct(id, (workout) => ({ ...workout, exercises: [] })),
  ).rejects.toThrow();

  await workoutsRepo.correct(id, () => null);
  expect(await workoutsRepo.get(id)).toBeNull();

  await workoutsRepo.start(today);
  const current = await workoutsRepo.inProgress();
  await expect(workoutsRepo.correct(current!._id, () => null)).rejects.toThrow();
  expect(await workoutsRepo.inProgress()).toEqual(current);
});
