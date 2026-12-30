import { type DurationDraft, readDuration, toDurationDraft } from '@/shared/dates/duration';
import type { Language } from '@/shared/i18n/languages';
import { convert, formatNumber, parseNumber, parseWhole } from '@/shared/quantity/quantity';
import type { PlannedSet } from '@/shared/plans/plannedSets';
import type { Weight } from '@/shared/types/quantity';
import {
  repsSchema,
  secondsSchema,
  setLimits,
  setWeightSchema,
  type WorkoutExercise,
  type WorkoutSet,
} from '@/shared/types/workout';

/** How the sets of an exercise are counted. */
export const methods = ['reps', 'time'] as const;

export type Method = (typeof methods)[number];

export const methodOf = (set: WorkoutSet): Method => ('reps' in set ? 'reps' : 'time');

/** As in its sets of today, as the last time, or as that exercise is usually done. */
export function startingMethod(
  sets: WorkoutSet[],
  last: WorkoutExercise | null,
  timed: boolean,
): Method {
  const known = sets[0] ?? last?.sets[0];
  if (known) return methodOf(known);
  return timed ? 'time' : 'reps';
}

/**
 * The set to suggest: the previous one of today, or the first one of the last time. The plan
 * decides the reps or the time, if it says something about this set.
 */
export function suggestedSet(
  sets: WorkoutSet[],
  last: WorkoutExercise | null,
  method: Method,
  planned?: PlannedSet,
): WorkoutSet | null {
  const known = sets.at(-1) ?? last?.sets[0];
  const set = known && methodOf(known) === method ? known : null;
  if (!planned || method !== ('reps' in planned ? 'reps' : 'time')) return set;

  const weight = set?.weight && { weight: set.weight };
  if ('seconds' in planned) return { seconds: planned.seconds, ...weight };
  if (typeof planned.reps === 'number') return { reps: planned.reps, ...weight };
  const { min, max } = planned.reps;
  const inside = set && 'reps' in set && set.reps >= min && set.reps <= max;
  return { reps: inside ? set.reps : min, ...weight };
}

/** The last unit used for the exercise, or the preferred one. */
export function startingUnit(
  sets: WorkoutSet[],
  last: WorkoutExercise | null,
  preferred: Weight['unit'],
): Weight['unit'] {
  const weighted = sets.findLast(({ weight }) => weight) ?? last?.sets.find(({ weight }) => weight);
  return weighted?.weight?.unit ?? preferred;
}

/** What is written in the boxes of a set. */
export type SetDraft = DurationDraft & {
  weight: string;
  unit: Weight['unit'];
  reps: string;
};

/** The texts of a set: to correct it, or to suggest it in gray. */
export function toDraft(
  set: WorkoutSet | null,
  unit: Weight['unit'],
  language: Language,
): SetDraft {
  const time = set && 'seconds' in set ? set.seconds : null;
  return {
    weight: set?.weight ? formatNumber(set.weight.value, language) : '',
    unit: set?.weight?.unit ?? unit,
    reps: set && 'reps' in set ? String(set.reps) : '',
    ...toDurationDraft(time),
  };
}

export type SetField = 'weight' | 'reps' | 'time';

const isEmpty = (text: string) => text.trim() === '';

/**
 * The set to save and what is wrong with it. An empty box takes its suggestion, and with none the
 * weight is left out. A suggested weight only counts in its own unit.
 */
export function checkSet(
  method: Method,
  draft: SetDraft,
  suggestion: WorkoutSet | null,
): { set: WorkoutSet; errors?: undefined } | { set: null; errors: SetField[] } {
  const errors: SetField[] = [];

  let weight: Weight | undefined;
  if (isEmpty(draft.weight)) {
    weight = suggestion?.weight?.unit === draft.unit ? suggestion.weight : undefined;
  } else if (parseNumber(draft.weight) !== 0) {
    const typed = setWeightSchema.safeParse({
      value: parseNumber(draft.weight),
      unit: draft.unit,
    });
    if (typed.success) weight = typed.data;
    else errors.push('weight');
  }

  if (method === 'reps') {
    const suggested = suggestion && 'reps' in suggestion ? suggestion.reps : null;
    const reps = repsSchema.safeParse(isEmpty(draft.reps) ? suggested : parseWhole(draft.reps));
    if (!reps.success) errors.push('reps');
    else if (errors.length === 0) return { set: { reps: reps.data, ...(weight && { weight }) } };
    return { set: null, errors };
  }

  const suggested = suggestion && 'seconds' in suggestion ? suggestion.seconds : null;
  const empty = isEmpty(draft.minutes) && isEmpty(draft.seconds);
  const seconds = secondsSchema.safeParse(empty ? suggested : readDuration(draft));
  if (!seconds.success) errors.push('time');
  else if (errors.length === 0) {
    return { set: { seconds: seconds.data, ...(weight && { weight }) } };
  }
  return { set: null, errors };
}

/** The highest weight a set accepts, in the unit being typed. */
export function weightLimitText(unit: Weight['unit'], language: Language): string {
  return formatNumber(Math.floor(convert(setLimits.weight, unit).value), language);
}
