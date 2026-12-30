import type { PlanSession } from '@/shared/types/plan';
import type { Workout, WorkoutExercise } from '@/shared/types/workout';

import { progressOf, sessionItems, setSkipped, suggestSession } from './session';
import { suggestedSet } from './setDraft';
import { finishWorkout } from './workout';

const session: PlanSession = {
  _id: 's1',
  name: 'Legs',
  exercises: [
    { exerciseId: 'leg-press', method: 'classic', sets: 4, reps: 10 },
    { exerciseId: 'plank', method: 'time', sets: 3, seconds: 45 },
  ],
};
const done = (exerciseId: string, replacesExerciseId?: string): WorkoutExercise => ({
  exerciseId,
  perSide: false,
  replacesExerciseId,
  sets: [{ reps: 10 }],
});
const workout = (...exercises: WorkoutExercise[]): Workout => ({
  _id: 'w1',
  date: '2026-12-20',
  status: 'inProgress',
  planId: 'p1',
  sessionId: 's1',
  exercises,
});

test('suggests what was never done, in order, and then what has waited the longest', () => {
  const sessions = ['a', 'b', 'c'].map((_id) => ({ _id }));
  expect(suggestSession(sessions, {})?._id).toBe('a');
  expect(suggestSession(sessions, { a: '2026-12-01' })?._id).toBe('b');
  const all = { a: '2026-12-20', b: '2026-12-18', c: '2026-12-19' };
  expect(suggestSession(sessions, all)?._id).toBe('b');
  expect(suggestSession(sessions, { ...all, a: '2026-12-18' })?._id).toBe('a');
  expect(suggestSession([], {})).toBeUndefined();
});

test('a replacement takes the place of the planned exercise, and an added one goes last', () => {
  const items = sessionItems(session, workout(done('curl'), done('squat', 'leg-press')));
  expect(items.map(({ exerciseId, planned }) => [exerciseId, planned?.exerciseId])).toEqual([
    ['squat', 'leg-press'],
    ['plank', 'plank'],
    ['curl', undefined],
  ]);
  expect(progressOf(items)).toEqual({ done: 2, total: 3 });
});

test('the planned exercise can also be done after replacing it', () => {
  const items = sessionItems(session, workout(done('squat', 'leg-press'), done('leg-press')));
  expect(items.map(({ exerciseId }) => exerciseId)).toEqual(['squat', 'plank', 'leg-press']);
});

test('a skipped exercise does not count, and it is not saved as skipped', () => {
  const skipped = setSkipped(workout(done('leg-press')), 'plank', true);
  expect(progressOf(sessionItems(session, skipped))).toEqual({ done: 1, total: 1 });
  expect(sessionItems(session, skipped)[1]).toMatchObject({ exerciseId: 'plank', skipped: true });
  expect(finishWorkout(skipped, new Date())).not.toHaveProperty('skipped');

  const back = setSkipped(skipped, 'plank', false);
  expect(progressOf(sessionItems(session, back))).toEqual({ done: 1, total: 2 });
});

test('the plan suggests the reps or the time, and the last sets suggest the weight', () => {
  const weight = { value: 60, unit: 'kg' as const };
  const previous = [{ reps: 7, weight }];
  expect(suggestedSet(previous, null, 'reps', { reps: 10 })).toEqual({ reps: 10, weight });
  expect(suggestedSet([], null, 'reps', { reps: 10 })).toEqual({ reps: 10 });
  expect(suggestedSet([], null, 'time', { seconds: 45 })).toEqual({ seconds: 45 });
  // For a range, what was done if it is inside it.
  expect(suggestedSet(previous, null, 'reps', { reps: { min: 6, max: 8 } })).toMatchObject({
    reps: 7,
  });
  expect(suggestedSet(previous, null, 'reps', { reps: { min: 8, max: 12 } })).toMatchObject({
    reps: 8,
  });
  // Counted in another way, the plan has nothing to suggest.
  expect(suggestedSet([], null, 'time', { reps: 10 })).toBeNull();
  expect(suggestedSet(previous, null, 'reps')).toEqual(previous[0]);
});
