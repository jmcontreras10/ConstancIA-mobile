import { addDays } from '@/shared/dates/localDay';
import type { Workout, WorkoutSet } from '@/shared/types/workout';

import {
  doneExercises,
  exerciseReport,
  recordsOf,
  totalsReport,
  weeklyAverage,
  whaleOfMonth,
} from './training';

const today = '2026-12-20';
const kg = (value: number) => ({ value, unit: 'kg' as const });
const lb = (value: number) => ({ value, unit: 'lb' as const });

function workout(
  date: string,
  exercises: Record<string, WorkoutSet[]>,
  ids: { planId: string; sessionId: string } | null = null,
): Workout {
  return {
    _id: `${date} ${Object.keys(exercises).join()}`,
    date,
    status: 'finished',
    planId: ids?.planId ?? null,
    sessionId: ids?.sessionId ?? null,
    exercises: Object.entries(exercises).map(([exerciseId, sets]) => ({
      exerciseId,
      perSide: false,
      sets,
    })),
  };
}
const plan = { planId: 'plan', sessionId: 'session' };
const recordOf = (...workouts: Workout[]) => recordsOf(doneExercises(workouts))[0]?.record;

test('120 lb are less than 55 kg', () => {
  const pounds = workout(today, { squat: [{ reps: 5, weight: lb(120) }] });
  const kilos = workout('2026-12-01', { squat: [{ reps: 5, weight: kg(55) }] });
  expect(recordOf(pounds, kilos)).toMatchObject({ date: '2026-12-01', weight: kg(55) });
});

test('a record counts the same in a free workout and in one of the plan', () => {
  const light = { squat: [{ reps: 5, weight: kg(60) }] };
  const heavy = { squat: [{ reps: 5, weight: kg(70) }] };
  const free = recordOf(workout(today, heavy), workout('2026-12-01', light, plan));
  const planned = recordOf(workout(today, heavy, plan), workout('2026-12-01', light));
  expect(free).toMatchObject({ date: today, weight: kg(70) });
  expect(planned).toEqual(free);
});

test('repeating a record keeps its first date, and the newest records go first', () => {
  const done = doneExercises([
    workout(today, { squat: [{ reps: 8, weight: kg(60) }] }),
    workout('2026-12-10', { row: [{ reps: 8, weight: kg(30) }] }),
    workout('2026-12-01', { squat: [{ reps: 5, weight: kg(60) }] }),
  ]);
  expect(done.map(({ exerciseId }) => exerciseId)).toEqual(['squat', 'row']);
  expect(recordsOf(done)).toMatchObject([
    { exerciseId: 'row', record: { date: '2026-12-10' } },
    { exerciseId: 'squat', record: { date: '2026-12-01', reps: 5 } },
  ]);
});

test('the best set is the heaviest, and with the same weight the one with more reps', () => {
  const sets = [
    { reps: 12, weight: kg(50) },
    { reps: 6, weight: kg(60) },
    { reps: 8, weight: kg(60) },
    { reps: 20 },
  ];
  expect(recordOf(workout(today, { squat: sets }))).toMatchObject({ weight: kg(60), reps: 8 });
});

test('timed exercises use the longest set, even with one logged by mistake as reps', () => {
  const sets = [{ seconds: 45, weight: kg(10) }, { seconds: 60 }, { reps: 90, weight: kg(5) }];
  expect(recordOf(workout(today, { plank: sets }))).toEqual({
    date: today,
    perSide: false,
    seconds: 60,
  });
});

test('an exercise always done without weight has nothing to show', () => {
  expect(doneExercises([workout(today, { pullUp: [{ reps: 10 }] })])).toEqual([]);
});

test('the chart has one place per day, with the better of two workouts', () => {
  const [{ bests }] = doneExercises([
    workout(today, { squat: [{ reps: 5, weight: kg(60) }] }),
    workout(today, { squat: [{ reps: 5, weight: kg(65) }] }),
    workout(addDays(today, -40), { squat: [{ reps: 5, weight: kg(90) }] }),
  ]);
  const days = exerciseReport(bests, 'month', today);
  expect(days).toHaveLength(30);
  expect(days.at(-1)?.best).toMatchObject({ weight: kg(65) });
  expect(days.filter(({ best }) => best)).toHaveLength(1);
});

describe('per week', () => {
  const one = () => 1;
  const on = (...daysAgo: number[]) =>
    daysAgo.map((ago) => workout(addDays(today, -ago), { squat: [{ reps: 5 }] }));

  test('every week is whole, and an empty one is a zero after the first workout', () => {
    const bars = totalsReport(on(0, 6, 7, 21), one, 'month', today);
    expect(bars.map(({ value }) => value)).toEqual([null, 1, 0, 1, 2]);
    expect(bars.at(-1)).toMatchObject({ from: '2026-12-14', to: today });
    expect(bars[0]).toMatchObject({ from: addDays(today, -34), to: addDays(today, -28) });
    expect(weeklyAverage(bars, 'month')).toBe(1);
  });

  test('a week shows its days, and adds them', () => {
    const bars = totalsReport(on(0, 0, 2), one, 'week', today);
    expect(bars.map(({ value }) => value)).toEqual([null, null, null, null, 1, 0, 2]);
    expect(weeklyAverage(bars, 'week')).toBe(3);
  });

  test('without workouts in the period there is no average', () => {
    expect(weeklyAverage(totalsReport([], one, 'year', today), 'year')).toBeNull();
    expect(weeklyAverage(totalsReport(on(60), one, 'month', today), 'month')).toBeNull();
  });
});

describe('whale of the month', () => {
  const lift = (date: string, load: number) =>
    workout(date, { squat: [{ reps: 100, weight: kg(load / 100) }] });

  test('adds only the workouts of this month', () => {
    const workouts = [lift(today, 10000), lift('2026-12-01', 8500), lift('2026-11-30', 20000)];
    expect(whaleOfMonth(workouts, 'kg', today)).toEqual({
      count: 0,
      lifted: kg(18500),
      goal: kg(30000),
    });
    expect(whaleOfMonth(workouts, 'kg', '2027-01-01')).toMatchObject({ count: 0, lifted: kg(0) });
  });

  test('30,000 kg are a whale, and the rest counts for the next one', () => {
    expect(whaleOfMonth([lift(today, 30000)], 'kg', today)).toMatchObject({
      count: 1,
      lifted: kg(0),
    });
    expect(whaleOfMonth([lift(today, 65000)], 'kg', today)).toMatchObject({
      count: 2,
      lifted: kg(5000),
    });
  });

  test('in lb only what is shown changes', () => {
    const { count, lifted, goal } = whaleOfMonth([lift(today, 15000)], 'lb', today);
    expect(count).toBe(0);
    expect(lifted.value / goal.value).toBeCloseTo(0.5);
    expect(goal.value).toBeCloseTo(66138.7, 1);
  });
});
