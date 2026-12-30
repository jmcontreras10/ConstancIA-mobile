import type { LocalDay } from '@/shared/dates/localDay';
import type { Plan, PlanExercise, PlanSession } from '@/shared/types/plan';
import type { Workout, WorkoutExercise } from '@/shared/types/workout';

/** What a workout has to do with the session of the plan it follows, as plain functions. */

/** Never done first, in the order of the plan, and then the one that has waited the longest. */
export function suggestSession<T extends { _id: string }>(
  sessions: T[],
  last: Record<string, LocalDay>,
): T | undefined {
  const lastOf = ({ _id }: T) => last[_id] ?? '';
  return sessions.reduce<T | undefined>(
    (best, session) => (best && lastOf(best) <= lastOf(session) ? best : session),
    undefined,
  );
}

/** The session a workout follows. Null when it is free. */
export function sessionOf(workout: Workout, plans: Plan[]): PlanSession | null {
  const plan = plans.find(({ _id }) => _id === workout.planId);
  return plan?.sessions.find(({ _id }) => _id === workout.sessionId) ?? null;
}

/** An exercise of the day: planned, done, or both. */
export type SessionItem = {
  /** The one to do: the planned one, or the one that took its place. */
  exerciseId: string;
  /** What the plan asks for. Missing in one that was added. */
  planned?: PlanExercise;
  /** What was done. Missing until its first set. */
  done?: WorkoutExercise;
  skipped: boolean;
};

/** The exercises of the session, in its order, and then the ones added that day. */
export function sessionItems(session: PlanSession, workout: Workout): SessionItem[] {
  const planned = session.exercises.map((exercise): SessionItem => {
    const { exerciseId } = exercise;
    const done =
      workout.exercises.find(({ replacesExerciseId }) => replacesExerciseId === exerciseId) ??
      workout.exercises.find((each) => each.exerciseId === exerciseId && !each.replacesExerciseId);
    return {
      exerciseId: done?.exerciseId ?? exerciseId,
      planned: exercise,
      done,
      skipped: !done && Boolean(workout.skipped?.includes(exerciseId)),
    };
  });
  const added = workout.exercises
    .filter((exercise) => !planned.some(({ done }) => done === exercise))
    .map((done): SessionItem => ({ exerciseId: done.exerciseId, done, skipped: false }));
  return [...planned, ...added];
}

/** The exercises done out of the ones of today. The skipped ones do not count. */
export function progressOf(items: SessionItem[]): { done: number; total: number } {
  return {
    done: items.filter(({ done }) => done).length,
    total: items.filter(({ skipped }) => !skipped).length,
  };
}

/** Marks a planned exercise as not for today, or brings it back. */
export function setSkipped(workout: Workout, exerciseId: string, skip: boolean): Workout {
  const others = (workout.skipped ?? []).filter((id) => id !== exerciseId);
  return { ...workout, skipped: skip ? [...others, exerciseId] : others };
}
