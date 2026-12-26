import { toLocalDay } from '@/shared/dates/localDay';
import type { Workout, WorkoutExercise, WorkoutSet } from '@/shared/types/workout';

/** Changes to a workout, as plain functions: each one returns the workout with the change. */

export function countSets(workout: Workout): number {
  return workout.exercises.reduce((total, { sets }) => total + sets.length, 0);
}

/** Its name, or its exercises when it has none. */
export function titleOf(workout: Workout, listed: { id: string; name: string }[]): string {
  if (workout.name) return workout.name;
  return workout.exercises
    .map(({ exerciseId }) => listed.find(({ id }) => id === exerciseId)?.name)
    .filter(Boolean)
    .join(' | ');
}

export function removeExercise(workout: Workout, exerciseId: string): Workout {
  const exercises = workout.exercises.filter((each) => each.exerciseId !== exerciseId);
  return { ...workout, exercises };
}

export function editExercise(
  workout: Workout,
  exerciseId: string,
  changes: Partial<Omit<WorkoutExercise, 'exerciseId' | 'sets'>>,
): Workout {
  const exercises = workout.exercises.map((each) =>
    each.exerciseId === exerciseId ? { ...each, ...changes } : each,
  );
  return { ...workout, exercises };
}

function editSets(
  workout: Workout,
  exerciseId: string,
  edit: (sets: WorkoutSet[]) => WorkoutSet[],
): Workout {
  const exercises = workout.exercises.map((each) =>
    each.exerciseId === exerciseId ? { ...each, sets: edit(each.sets) } : each,
  );
  return { ...workout, exercises };
}

/** The first set of an exercise is what adds it to the workout. */
export function addSet(
  workout: Workout,
  {
    exerciseId,
    perSide,
    replacesExerciseId,
  }: Pick<WorkoutExercise, 'exerciseId' | 'perSide' | 'replacesExerciseId'>,
  set: WorkoutSet,
  now: Date,
): Workout {
  const exists = workout.exercises.some((each) => each.exerciseId === exerciseId);
  const exercises = exists
    ? workout.exercises
    : [...workout.exercises, { exerciseId, perSide, replacesExerciseId, sets: [] }];
  const changed = editSets({ ...workout, exercises }, exerciseId, (sets) => [...sets, set]);
  const added = editExercise(changed, exerciseId, { perSide });
  // One added later, to a finished workout, says nothing about when it was done.
  return workout.status === 'finished' ? added : { ...added, lastSetAt: now.toISOString() };
}

export function replaceSet(workout: Workout, exerciseId: string, index: number, set: WorkoutSet) {
  return editSets(workout, exerciseId, (sets) =>
    sets.map((each, i) =>
      i === index ? { ...set, ...(each.round && { round: each.round }) } : each,
    ),
  );
}

/** With its last set, the exercise leaves the workout too. */
export function removeSet(workout: Workout, exerciseId: string, index: number): Workout {
  const changed = editSets(workout, exerciseId, (sets) => sets.filter((_, i) => i !== index));
  return { ...changed, exercises: changed.exercises.filter(({ sets }) => sets.length > 0) };
}

/**
 * The finished workout, with only the exercises that were done. Null when there is nothing to
 * save. Closed on a later day, it finished with its last set, not when it was closed.
 */
export function finishWorkout(
  workout: Workout,
  now: Date,
  texts: { name?: string; note?: string } = {},
): Workout | null {
  const exercises = workout.exercises.filter(({ sets }) => sets.length > 0);
  if (exercises.length === 0) return null;

  const { lastSetAt, skipped: _, ...rest } = workout;
  const closed = now.toISOString();
  const end = workout.date === toLocalDay(now) ? closed : (lastSetAt ?? closed);
  return {
    ...rest,
    status: 'finished',
    finishedAt: workout.startedAt && end,
    name: texts.name?.trim() || undefined,
    note: texts.note?.trim() || undefined,
    exercises,
  };
}
