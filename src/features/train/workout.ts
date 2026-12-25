import { toLocalDay } from '@/shared/dates/localDay';
import type { Workout, WorkoutExercise, WorkoutSet } from '@/shared/types/workout';

/** Changes to a workout, as plain functions: each one returns the workout with the change. */

export function countSets(workout: Workout): number {
  return workout.exercises.reduce((total, { sets }) => total + sets.length, 0);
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
  { exerciseId, perSide }: Pick<WorkoutExercise, 'exerciseId' | 'perSide'>,
  set: WorkoutSet,
  now: Date,
): Workout {
  const exists = workout.exercises.some((each) => each.exerciseId === exerciseId);
  const exercises = exists
    ? workout.exercises
    : [...workout.exercises, { exerciseId, perSide, sets: [] }];
  const changed = editSets({ ...workout, exercises }, exerciseId, (sets) => [...sets, set]);
  return { ...editExercise(changed, exerciseId, { perSide }), lastSetAt: now.toISOString() };
}

export function replaceSet(workout: Workout, exerciseId: string, index: number, set: WorkoutSet) {
  return editSets(workout, exerciseId, (sets) => sets.map((each, i) => (i === index ? set : each)));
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

  const { lastSetAt, ...rest } = workout;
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

/** The exercise to go back to: the last one of the list. */
export function exerciseToOpen({ exercises }: Workout): string | undefined {
  return exercises.at(-1)?.exerciseId;
}
