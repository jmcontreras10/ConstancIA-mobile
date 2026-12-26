import { type DurationDraft, readDuration, toDurationDraft } from '@/shared/dates/duration';
import { parseWhole } from '@/shared/quantity/quantity';
import {
  type PlanExercise,
  planExerciseSchema,
  planLimits,
  type PlanReps,
} from '@/shared/types/plan';
import { repsSchema, secondsSchema } from '@/shared/types/workout';

export const methods = ['classic', 'custom', 'time'] as const;

export type Method = (typeof methods)[number];

/** One number of reps, or a range when the second box is written too. */
export type RepsDraft = { from: string; to: string };
export type CustomSetDraft = RepsDraft & { drop: boolean };

/** What is written in the boxes. Each method keeps its own while another one is chosen. */
export type ExerciseDraft = {
  method: Method;
  sets: string;
  reps: RepsDraft;
  custom: CustomSetDraft[];
  time: DurationDraft;
};

export const emptySet: CustomSetDraft = { from: '', to: '', drop: false };

const toRepsDraft = (reps: PlanReps): RepsDraft =>
  typeof reps === 'number'
    ? { from: String(reps), to: '' }
    : { from: String(reps.min), to: String(reps.max) };

/** The boxes of an exercise of the session, or empty ones for a new exercise. */
export function toDraft(exercise: PlanExercise | undefined, timed: boolean): ExerciseDraft {
  return {
    method: exercise?.method ?? (timed ? 'time' : 'classic'),
    sets: exercise && exercise.method !== 'custom' ? String(exercise.sets) : '',
    reps: exercise?.method === 'classic' ? toRepsDraft(exercise.reps) : { from: '', to: '' },
    custom:
      exercise?.method === 'custom'
        ? exercise.sets.map(({ reps, drop }) => ({ ...toRepsDraft(reps), drop: drop ?? false }))
        : [emptySet, emptySet, emptySet],
    time: toDurationDraft(exercise?.method === 'time' ? exercise.seconds : null),
  };
}

/** Removes a set. The new first one cannot be a drop, because nothing comes before it. */
export const removeSet = (sets: CustomSetDraft[], index: number): CustomSetDraft[] =>
  sets
    .filter((_set, other) => other !== index)
    .map((set, position) => (position === 0 ? { ...set, drop: false } : set));

function readReps({ from, to }: RepsDraft): PlanReps | null {
  const min = repsSchema.safeParse(parseWhole(from));
  if (!min.success) return null;
  if (to.trim() === '') return min.data;
  const max = repsSchema.safeParse(parseWhole(to));
  if (!max.success || max.data < min.data) return null;
  return max.data === min.data ? min.data : { min: min.data, max: max.data };
}

function readSets(text: string): number | null {
  const sets = parseWhole(text);
  return sets !== null && sets >= 1 && sets <= planLimits.sets ? sets : null;
}

export type DraftErrors = {
  sets?: boolean;
  reps?: boolean;
  time?: boolean;
  /** The position of each set of Custom that is wrong. */
  custom?: number[];
};

/** The exercise to save, or what is wrong with it. */
export function checkDraft(
  exerciseId: string,
  draft: ExerciseDraft,
): { exercise: PlanExercise; errors?: undefined } | { exercise: null; errors: DraftErrors } {
  if (draft.method === 'custom') {
    const reps = draft.custom.map(readReps);
    const custom = reps.flatMap((each, index) => (each === null ? [index] : []));
    if (custom.length > 0) return { exercise: null, errors: { custom } };
    const sets = reps.map((each, index) => ({
      reps: each,
      ...(draft.custom[index].drop && { drop: true }),
    }));
    return { exercise: planExerciseSchema.parse({ exerciseId, method: 'custom', sets }) };
  }

  const sets = readSets(draft.sets);
  if (draft.method === 'classic') {
    const reps = readReps(draft.reps);
    if (sets !== null && reps !== null)
      return { exercise: { exerciseId, method: 'classic', sets, reps } };
    return { exercise: null, errors: { sets: sets === null, reps: reps === null } };
  }

  const seconds = secondsSchema.safeParse(readDuration(draft.time));
  if (sets !== null && seconds.success)
    return { exercise: { exerciseId, method: 'time', sets, seconds: seconds.data } };
  return { exercise: null, errors: { sets: sets === null, time: !seconds.success } };
}
