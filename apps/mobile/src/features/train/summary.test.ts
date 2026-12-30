import type { Workout, WorkoutExercise, WorkoutSet } from '@/shared/types/workout';

import { compareLoad, durationOf, finishTimeAt, totalTime } from './summary';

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
