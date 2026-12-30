import { addDays, type LocalDay } from '@/shared/dates/localDay';
import { daysOf, type Period } from '@/shared/dates/period';
import { convert } from '@/shared/quantity/quantity';
import type { Weight } from '@/shared/types/quantity';
import type { Workout, WorkoutExercise } from '@/shared/types/workout';
import { totalLoad } from '@/shared/workouts/totalLoad';

import type { Bar, Slot } from './reports';

// Every function here receives the finished workouts from the newest to the oldest. It does not
// matter whether they followed a plan.

/** The best set of an exercise in one workout. */
export type Best = { date: LocalDay; perSide: boolean } & (
  | { weight: Weight; reps: number }
  /** For timed exercises, with or without weight. */
  | { seconds: number }
);

/** Its place in a chart: the weight in the unit of the chart, or the seconds. */
export const bestValue = (best: Best, unit: Weight['unit']) =>
  'seconds' in best ? best.seconds : convert(best.weight, unit).value;

/** What is compared: kg or seconds. An exercise never mixes both. */
const sizeOf = (best: Best) => bestValue(best, 'kg');

const repsOf = (best: Best) => ('reps' in best ? best.reps : 0);

/** Heavier or longer. With the same weight, more reps. */
const isBetter = (one: Best, other: Best) =>
  sizeOf(one) > sizeOf(other) || (sizeOf(one) === sizeOf(other) && repsOf(one) > repsOf(other));

const bestOf = (bests: Best[]): Best | null =>
  bests.reduce<Best | null>((best, each) => (!best || isBetter(each, best) ? each : best), null);

function bestInWorkout(
  { sets, perSide }: WorkoutExercise,
  date: LocalDay,
  timed: boolean,
): Best | null {
  return bestOf(
    sets.flatMap((set): Best[] => {
      if ('seconds' in set) return timed ? [{ date, perSide, seconds: set.seconds }] : [];
      return !timed && set.weight ? [{ date, perSide, weight: set.weight, reps: set.reps }] : [];
    }),
  );
}

export type DoneExercise = {
  exerciseId: string;
  timed: boolean;
  /** One per workout, from the oldest to the newest. Never empty. */
  bests: Best[];
};

/** The exercises with a weight or a time to show, starting with the last one done. */
export function doneExercises(workouts: Workout[]): DoneExercise[] {
  const byExercise = new Map<string, { date: LocalDay; done: WorkoutExercise }[]>();
  for (const { date, exercises } of workouts) {
    for (const done of exercises) {
      const all = byExercise.get(done.exerciseId);
      if (all) all.push({ date, done });
      else byExercise.set(done.exerciseId, [{ date, done }]);
    }
  }
  return [...byExercise].flatMap(([exerciseId, all]) => {
    const sets = all.flatMap(({ done }) => done.sets);
    // A set logged with the wrong method does not change what the exercise is.
    const timed = sets.filter((set) => 'seconds' in set).length > sets.length / 2;
    const bests = all
      .map(({ date, done }) => bestInWorkout(done, date, timed))
      .filter((best) => best !== null)
      .reverse();
    return bests.length > 0 ? [{ exerciseId, timed, bests }] : [];
  });
}

/** The heaviest or longest ever, with the first date it was reached. */
export function recordOf({ bests }: DoneExercise): Best {
  return bests.reduce((record, best) => (sizeOf(best) > sizeOf(record) ? best : record));
}

export type DoneRecord = { exerciseId: string; record: Best };

/** The record of every exercise, starting with the newest one. */
export function recordsOf(done: DoneExercise[]): DoneRecord[] {
  return done
    .map((each) => ({ exerciseId: each.exerciseId, record: recordOf(each) }))
    .sort((a, b) => b.record.date.localeCompare(a.record.date));
}

export type BestDay = Slot & { best: Best | null };

/** One place per day. Two workouts on the same day share it, with the better of the two. */
export function exerciseReport(bests: Best[], period: Period, today: LocalDay): BestDay[] {
  return daysOf(period, today).map((day) => ({
    from: day,
    to: day,
    best: bestOf(bests.filter(({ date }) => date === day)),
  }));
}

/**
 * What the workouts of each week add up to, or of each day when the period is a week. The weeks
 * are counted back from today and are always whole, so they can be compared. One with no workouts
 * is a zero, but before the first workout there is nothing: null.
 */
export function totalsReport(
  workouts: Workout[],
  valueOf: (workout: Workout) => number,
  period: Period,
  today: LocalDay,
): Bar[] {
  const firstWorkout = workouts.at(-1)?.date;
  const length = period === 'week' ? 1 : 7;
  const count = Math.ceil(daysOf(period, today).length / length);
  return Array.from({ length: count }, (_, index) => {
    const to = addDays(today, (index + 1 - count) * length);
    const from = addDays(to, 1 - length);
    if (!firstWorkout || to < firstWorkout) return { from, to, value: null };
    const done = workouts.filter(({ date }) => date >= from && date <= to);
    return { from, to, value: done.reduce((total, workout) => total + valueOf(workout), 0) };
  });
}

/** The reports that add up the workouts of each week. */
export const totals = ['load', 'workouts'] as const;

export type Total = (typeof totals)[number];

/** What each workout adds to a report. */
export const totalOf = (metric: Total, unit: Weight['unit']) => (workout: Workout) =>
  metric === 'load' ? totalLoad(workout, unit).value : 1;

/** The average of the weeks since the first workout. Null when nothing was done in them. */
export function weeklyAverage(bars: Bar[], period: Period): number | null {
  const values = bars.map(({ value }) => value).filter((value) => value !== null);
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total === 0) return null;
  // The bars of a week are its days.
  return period === 'week' ? total : total / values.length;
}

/** A humpback whale. */
const whale: Weight = { value: 30000, unit: 'kg' };

export type WhaleProgress = {
  /** The ones already lifted this month. */
  count: number;
  /** What counts for the next one, and what it weighs. */
  lifted: Weight;
  goal: Weight;
};

/** Everything lifted since the first day of the month, compared with a whale. */
export function whaleOfMonth(
  workouts: Workout[],
  unit: Weight['unit'],
  today: LocalDay,
): WhaleProgress {
  const month = today.slice(0, 7);
  const total = workouts
    .filter(({ date }) => date.startsWith(month))
    .reduce((sum, workout) => sum + totalLoad(workout, 'kg').value, 0);
  const count = Math.floor(total / whale.value);
  return {
    count,
    lifted: convert({ value: total - count * whale.value, unit: 'kg' }, unit),
    goal: convert(whale, unit),
  };
}
