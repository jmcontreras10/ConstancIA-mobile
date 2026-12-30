import type { PlanExercise } from '@/shared/types/plan';

import { checkDraft, type ExerciseDraft, removeSet, toDraft } from './exerciseDraft';

const empty = toDraft(undefined, false);
const check = (changes: Partial<ExerciseDraft>) => checkDraft('squat', { ...empty, ...changes });
const set = (from: string, to = '', drop = false) => ({ from, to, drop });

test('starts with time only for a timed exercise', () => {
  expect(empty.method).toBe('classic');
  expect(toDraft(undefined, true).method).toBe('time');
});

test.each<PlanExercise>([
  { exerciseId: 'squat', method: 'classic', sets: 4, reps: 10 },
  { exerciseId: 'squat', method: 'classic', sets: 4, reps: { min: 8, max: 12 } },
  { exerciseId: 'squat', method: 'time', sets: 3, seconds: 45 },
  { exerciseId: 'squat', method: 'time', sets: 1, seconds: 1800 },
  {
    exerciseId: 'squat',
    method: 'custom',
    sets: [{ reps: 12 }, { reps: { min: 8, max: 10 } }, { reps: 6, drop: true }],
  },
])('opening and saving changes nothing: %j', (exercise) => {
  expect(checkDraft('squat', toDraft(exercise, false)).exercise).toEqual(exercise);
});

test('a range needs its numbers in order, and two equal ones are a single number', () => {
  const reps = (from: string, to: string) => check({ sets: '4', reps: { from, to } });
  expect(reps('12', '8').errors).toEqual({ sets: false, reps: true });
  expect(reps('', '8').errors).toBeDefined();
  expect(reps('10', '10').exercise).toMatchObject({ reps: 10 });
});

test('says what is wrong', () => {
  expect(check({}).errors).toEqual({ sets: true, reps: true });
  expect(check({ sets: '51', reps: set('10') }).errors).toEqual({ sets: true, reps: false });
  expect(check({ method: 'time', sets: '3' }).errors).toEqual({ sets: false, time: true });
  const custom = [set('12'), set(''), set('0')];
  expect(check({ method: 'custom', custom }).errors).toEqual({ custom: [1, 2] });
});

test('without the first set, the next one is no longer a drop', () => {
  expect(removeSet([set('12'), set('8', '', true), set('6', '', true)], 0)).toEqual([
    set('8'),
    set('6', '', true),
  ]);
});
