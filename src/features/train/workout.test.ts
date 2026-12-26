import type { Workout } from '@/shared/types/workout';

import { addSet, finishWorkout, removeSet } from './workout';

const at = (day: number, hour: number) => new Date(2026, 11, day, hour);

const workout: Workout = {
  _id: '6f1c1f0e-7d1b-4c53-9a51-0d6c3f4f8a11',
  date: '2026-12-01',
  status: 'inProgress',
  startedAt: at(1, 18).toISOString(),
  planId: null,
  sessionId: null,
  exercises: [],
};
const squat = { exerciseId: 'squat', perSide: false };
const logged = addSet(workout, squat, { reps: 8 }, at(1, 19));

test('the first set adds the exercise, and the next ones go with it', () => {
  const twice = addSet(logged, { ...squat, perSide: true }, { reps: 6 }, at(1, 19));
  expect(twice.exercises).toEqual([
    { exerciseId: 'squat', perSide: true, sets: [{ reps: 8 }, { reps: 6 }] },
  ]);
});

test('a set added to a finished workout does not change its times', () => {
  const finished = finishWorkout(logged, at(1, 20))!;
  const corrected = addSet(finished, squat, { reps: 5 }, at(3, 9));
  expect(corrected.finishedAt).toBe(finished.finishedAt);
  expect(corrected).not.toHaveProperty('lastSetAt');
});

test('the exercise leaves with its last set', () => {
  expect(removeSet(logged, 'squat', 0).exercises).toEqual([]);
});

test('finishing keeps only the exercises that were done, and trims the texts', () => {
  const empty = { exerciseId: 'plank', perSide: false, sets: [] };
  const extra = { ...logged, exercises: [...logged.exercises, empty] };
  const finished = finishWorkout(extra, at(1, 20), { name: ' Legs ', note: ' ' });
  expect(finished).toMatchObject({
    status: 'finished',
    finishedAt: at(1, 20).toISOString(),
    name: 'Legs',
    note: undefined,
  });
  expect(finished?.exercises.map(({ exerciseId }) => exerciseId)).toEqual(['squat']);
  expect(finished).not.toHaveProperty('lastSetAt');
});

test('closed on a later day, it finished with its last set', () => {
  expect(finishWorkout(logged, at(2, 9))?.finishedAt).toBe(at(1, 19).toISOString());
});

test('a workout logged on another day has no finish time', () => {
  expect(finishWorkout({ ...logged, startedAt: undefined }, at(2, 9))?.finishedAt).toBeUndefined();
});

test('there is nothing to finish without sets', () => {
  expect(finishWorkout(workout, at(1, 20))).toBeNull();
});
