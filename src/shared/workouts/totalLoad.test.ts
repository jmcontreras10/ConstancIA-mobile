import type { Workout, WorkoutExercise, WorkoutSet } from '@/shared/types/workout';

import { totalLoad } from './totalLoad';

function workout(sets: WorkoutSet[], changes: Partial<WorkoutExercise> = {}): Workout {
  return {
    _id: '6f1c1f0e-7d1b-4c53-9a51-0d6c3f4f8a11',
    date: '2026-12-01',
    status: 'finished',
    planId: null,
    sessionId: null,
    exercises: [{ exerciseId: 'squat', perSide: false, sets, ...changes }],
  };
}
const kg = (value: number) => ({ value, unit: 'kg' as const });
const lb = (value: number) => ({ value, unit: 'lb' as const });

test('3 sets of 10 reps at 60 kg are 1,800 kg', () => {
  const set = { reps: 10, weight: kg(60) };
  expect(totalLoad(workout([set, set, set]), 'kg')).toEqual(kg(1800));
});

test('Per side does not double the load', () => {
  const sets = [{ reps: 10, weight: kg(20) }];
  expect(totalLoad(workout(sets, { perSide: true }), 'kg')).toEqual(kg(200));
});

test('the load adds kg and lb, and leaves out sets with no weight or with a time', () => {
  const sets = [
    { reps: 10, weight: kg(10) },
    { reps: 10, weight: lb(100) },
    { reps: 12 },
    { seconds: 45, weight: kg(10) },
  ];
  expect(totalLoad(workout(sets), 'kg').value).toBeCloseTo(553.59, 2);
  expect(totalLoad(workout(sets), 'lb').value).toBeCloseTo(1220.46, 2);
});
