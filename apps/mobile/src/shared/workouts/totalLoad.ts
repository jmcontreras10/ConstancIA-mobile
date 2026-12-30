import { convert } from '@/shared/quantity/quantity';
import type { Weight } from '@/shared/types/quantity';
import type { Workout } from '@/shared/types/workout';

/**
 * Weight × reps of every set, each weight as it was entered. Per side never changes it. It is
 * calculated each time and never stored.
 */
export function totalLoad(workout: Workout, unit: Weight['unit']): Weight {
  let value = 0;
  for (const { sets } of workout.exercises) {
    for (const set of sets) {
      if ('reps' in set && set.weight) value += convert(set.weight, unit).value * set.reps;
    }
  }
  return { value, unit };
}
