import { convert } from '@/shared/quantity/quantity';
import type { Weight } from '@/shared/types/quantity';
import type { Workout } from '@/shared/types/workout';

/** What a workout adds up to. It is calculated each time and never stored. */

/** Weight × reps of every set, each weight as it was entered. Per side never changes it. */
export function totalLoad(workout: Workout, unit: Weight['unit']): Weight {
  let value = 0;
  for (const { sets } of workout.exercises) {
    for (const set of sets) {
      if ('reps' in set && set.weight) value += convert(set.weight, unit).value * set.reps;
    }
  }
  return { value, unit };
}

/** The time of every timed set, in seconds. */
export function totalTime(workout: Workout): number {
  return workout.exercises
    .flatMap(({ sets }) => sets)
    .reduce((total, set) => total + ('seconds' in set ? set.seconds : 0), 0);
}

const minute = 60 * 1000;
const wholeMinutes = (time: string | Date) => Math.floor(new Date(time).getTime() / minute);

/** The minutes between the start and the finish, as a clock shows them. Null if they are not known. */
export function durationOf({ startedAt, finishedAt }: Workout): number | null {
  if (!startedAt || !finishedAt) return null;
  return Math.max(0, wholeMinutes(finishedAt) - wholeMinutes(startedAt));
}

/**
 * The finish time for the hour chosen on a clock. One earlier than the start is on the next day,
 * for a workout that goes past midnight.
 */
export function finishTimeAt(startedAt: string, clock: Date): Date {
  const finish = new Date(startedAt);
  finish.setHours(clock.getHours(), clock.getMinutes(), 0, 0);
  if (wholeMinutes(finish) === wholeMinutes(startedAt)) return new Date(startedAt);
  if (finish < new Date(startedAt)) finish.setDate(finish.getDate() + 1);
  return finish;
}

/** From the lightest to the heaviest, in kg. The whale is left for the monthly achievement. */
const references = [
  ['bicycle', 10],
  ['washingMachine', 70],
  ['motorcycle', 200],
  ['piano', 450],
  ['car', 1400],
  ['asianElephant', 4000],
  ['africanElephant', 6000],
] as const;

export type Reference = (typeof references)[number][0];

/** The heaviest thing that does not weigh more than the load, and how many of them fit in it. */
export function compareLoad(load: Weight): { reference: Reference; count: number } | null {
  const { value } = convert(load, 'kg');
  const found = references.findLast(([, weight]) => weight <= value);
  return found ? { reference: found[0], count: Math.floor(value / found[1]) } : null;
}
