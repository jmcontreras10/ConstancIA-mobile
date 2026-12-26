import type { Workout, WorkoutExercise, WorkoutSet } from '@/shared/types/workout';

import { compareLoad, durationOf, finishTimeAt, totalLoad, totalTime } from './summary';

const at = (hour: number, minutes: number, seconds = 0) =>
  new Date(2026, 11, 1, hour, minutes, seconds);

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

test('the total time adds every timed set', () => {
  expect(totalTime(workout([{ seconds: 1800 }, { seconds: 45 }, { reps: 5 }]))).toBe(1845);
});

test('from 6:00 p.m. to 6:52 p.m. are 52 minutes, whatever the seconds', () => {
  const between = (start: Date, end: Date) =>
    durationOf({
      ...workout([]),
      startedAt: start.toISOString(),
      finishedAt: end.toISOString(),
    });
  expect(between(at(18, 0), at(18, 52))).toBe(52);
  expect(between(at(18, 0, 50), at(18, 52, 10))).toBe(52);
  expect(between(at(18, 0), at(17, 0))).toBe(0);
});

test('a workout of an earlier day has no duration', () => {
  expect(durationOf(workout([]))).toBeNull();
});

test('a corrected finish time is on the day of the start, or past midnight', () => {
  const start = at(18, 0, 30).toISOString();
  expect(finishTimeAt(start, at(18, 52))).toEqual(at(18, 52));
  expect(finishTimeAt(start, at(0, 20))).toEqual(new Date(2026, 11, 2, 0, 20));
  // The same minute is not almost a day later.
  expect(finishTimeAt(start, at(18, 0))).toEqual(new Date(start));
});

test('compares the load with the heaviest thing that fits in it', () => {
  expect(compareLoad(kg(9))).toBeNull();
  expect(compareLoad(kg(300))).toEqual({ reference: 'motorcycle', count: 1 });
  expect(compareLoad(kg(450))).toEqual({ reference: 'piano', count: 1 });
  expect(compareLoad(kg(2800))).toEqual({ reference: 'car', count: 2 });
  expect(compareLoad(kg(35000))).toEqual({ reference: 'africanElephant', count: 5 });
  expect(compareLoad(lb(1000))).toEqual({ reference: 'piano', count: 1 });
});
