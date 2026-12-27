import { groupTogether, separate } from '@/shared/supersets/supersets';
import type { Workout, WorkoutExercise, WorkoutSet } from '@/shared/types/workout';

import type { SessionItem } from './session';

/** The exercises of a workout that are done together, as plain functions. */

/** One of them, and the planned exercise it takes the place of. */
export type Member = { exerciseId: string; replaces?: string };

/** The members as a text, to keep them in the address of the screen. */
export const writeMembers = (members: Member[]) =>
  members
    .map(({ exerciseId, replaces }) => (replaces ? `${exerciseId}:${replaces}` : exerciseId))
    .join(',');

export const readMembers = (text: string | undefined): Member[] =>
  (text ?? '')
    .split(',')
    .filter(Boolean)
    .map((part) => {
      const [exerciseId = '', replaces] = part.split(':');
      return { exerciseId, ...(replaces && { replaces }) };
    });

/** The superset an exercise of a free workout was done in, or nothing if it was done alone. */
export function supersetOf(workout: Workout, exerciseId: string): Member[] {
  const id = workout.exercises.find((each) => each.exerciseId === exerciseId)?.supersetId;
  const together = workout.exercises.filter(({ supersetId }) => id && supersetId === id);
  return together.length > 1 ? together.map((each) => ({ exerciseId: each.exerciseId })) : [];
}

/** The same when following a plan, without the exercises skipped today. */
export function plannedSupersetOf(items: SessionItem[], item: SessionItem): Member[] {
  const id = item.planned?.supersetId;
  const together = items.filter(
    (each) => id && each.planned?.supersetId === id && (!each.skipped || each === item),
  );
  if (together.length < 2) return [];
  return together.map(({ exerciseId, done }) => ({
    exerciseId,
    replaces: done?.replacesExerciseId,
  }));
}

/** Its sets, each one with its place in the superset. */
function withRounds(sets: WorkoutSet[]) {
  let last = 0;
  // One saved outside of the superset goes after the one before it.
  return sets.map((set) => ({ ...set, round: (last = set.round ?? last + 1) }));
}

/** The rounds that have a set of any of these exercises, in order. */
export function roundsOf(exercises: WorkoutExercise[]): number[] {
  const rounds = exercises.flatMap(({ sets }) => withRounds(sets).map(({ round }) => round));
  return [...new Set(rounds)].sort((a, b) => a - b);
}

/** Where the set of a round is in an exercise. -1 if it was left out of it. */
export const indexIn = (exercise: WorkoutExercise | undefined, round: number) =>
  withRounds(exercise?.sets ?? []).findIndex((set) => set.round === round);

const withoutRounds = (exercise: WorkoutExercise): WorkoutExercise => ({
  ...exercise,
  sets: exercise.sets.map(({ round: _, ...set }) => set),
});

/** An exercise that is done alone has no rounds. */
const clearRounds = (exercises: WorkoutExercise[]) =>
  exercises.map((each) => (each.supersetId ? each : withoutRounds(each)));

/**
 * Groups exercises that already have sets. The first set of each one goes with the first ones. Only
 * those that were already done together keep their rounds.
 */
export function groupDone(workout: Workout, exerciseIds: string[], supersetId: string): Workout {
  const chosen = workout.exercises.filter(({ exerciseId }) => exerciseIds.includes(exerciseId));
  const together = (id: string | undefined) =>
    id !== undefined && chosen.filter((each) => each.supersetId === id).length > 1;
  const exercises = workout.exercises.map((each) =>
    chosen.includes(each) && !together(each.supersetId) ? withoutRounds(each) : each,
  );
  return {
    ...workout,
    exercises: clearRounds(groupTogether(exercises, exerciseIds, supersetId)),
  };
}

export const ungroupDone = (workout: Workout, supersetId: string): Workout => ({
  ...workout,
  exercises: clearRounds(separate(workout.exercises, supersetId)),
});

/** What was done of an exercise in a round. Null takes it out of it. */
export type RoundEntry = Pick<WorkoutExercise, 'exerciseId' | 'perSide' | 'replacesExerciseId'> & {
  set: WorkoutSet | null;
};

/**
 * Saves a round, new or corrected. The exercises that are not in `entries` stay as they were, and
 * one with no sets left leaves the workout. In a free workout, `supersetId` joins the new ones.
 */
export function saveRound(
  workout: Workout,
  round: number,
  entries: RoundEntry[],
  now: Date,
  supersetId?: string,
): Workout {
  let exercises = workout.exercises;
  let added = false;
  for (const { set, ...entry } of entries) {
    const before = exercises.find(({ exerciseId }) => exerciseId === entry.exerciseId);
    const saved = withRounds(before?.sets ?? []);
    added ||= Boolean(set) && !saved.some((each) => each.round === round);
    const sets = [
      ...saved.filter((each) => each.round !== round),
      ...(set ? [{ ...set, round }] : []),
    ].sort((a, b) => a.round - b.round);
    if (before) {
      const after = { ...before, perSide: entry.perSide, sets };
      exercises = exercises.map((each) => (each === before ? after : each));
    } else if (set) {
      exercises = [...exercises, { ...entry, ...(supersetId && { supersetId }), sets }];
    }
  }
  return {
    ...workout,
    exercises: exercises.filter(({ sets }) => sets.length > 0),
    ...(added && { lastSetAt: now.toISOString() }),
  };
}
