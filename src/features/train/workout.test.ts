import type { Workout } from '@/shared/types/workout';

import { addExercise, addSet, exerciseToOpen, finishWorkout, removeSet } from './workout';

const at = (day: number, hour: number) => new Date(2026, 11, day, hour);

const workout: Workout = {
  _id: '6f1c1f0e-7d1b-4c53-9a51-0d6c3f4f8a11',
  date: '2026-12-01',
  status: 'inProgress',
  startedAt: at(1, 18).toISOString(),
  planId: null,
  sessionId: null,
  exercises: [
    { exerciseId: 'squat', perSide: false, sets: [] },
    { exerciseId: 'plank', perSide: false, sets: [] },
  ],
};
const logged = addSet(workout, 'squat', { reps: 8 }, at(1, 19));

test('an exercise already in the workout is not repeated', () => {
  expect(addExercise(workout, 'squat', true)).toBe(workout);
  expect(addExercise(workout, 'row', true).exercises[2]).toEqual({
    exerciseId: 'row',
    perSide: true,
    sets: [],
  });
});

test('finishing keeps only the exercises that were done, and trims the texts', () => {
  const finished = finishWorkout(logged, at(1, 20), { name: ' Legs ', note: ' ' });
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
  expect(finishWorkout(removeSet(logged, 'squat', 0), at(1, 20))).toBeNull();
});

test('opens the last exercise with sets, or the first one', () => {
  expect(exerciseToOpen(workout)).toBe('squat');
  expect(exerciseToOpen(addSet(logged, 'plank', { seconds: 45 }, at(1, 19)))).toBe('plank');
  expect(exerciseToOpen({ ...workout, exercises: [] })).toBeUndefined();
});
