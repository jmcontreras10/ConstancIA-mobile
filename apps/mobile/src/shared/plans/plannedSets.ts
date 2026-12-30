import type { PlanExercise, PlanReps } from '@/shared/types/plan';

/** What the plan asks for in one set. */
export type PlannedSet = { reps: PlanReps; drop?: true } | { seconds: number };

/** Every set of a planned exercise, one by one. */
export function plannedSets(exercise: PlanExercise): PlannedSet[] {
  switch (exercise.method) {
    case 'classic':
      return Array.from({ length: exercise.sets }, () => ({ reps: exercise.reps }));
    case 'custom':
      return exercise.sets;
    case 'time':
      return Array.from({ length: exercise.sets }, () => ({ seconds: exercise.seconds }));
  }
}
