import { plansRepo } from '@/shared/repositories/plansRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import type { LockedPlan } from '@/shared/types/plan';
import type { Workout } from '@/shared/types/workout';

import { sessionOf } from './session';

/** Finds the session a workout followed, even if its plan is closed. */
export function useSessions() {
  const { status, data: plans, reload } = useLiveData(plansRepo.table, plansRepo.all);
  return {
    status,
    reload,
    sessionOf: (workout: Workout | null | undefined) =>
      workout && plans ? sessionOf(workout, plans) : null,
  };
}

/** The active plan, if there is one, and the last day each session was done. */
export function useActivePlan() {
  const plans = useLiveData(plansRepo.table, plansRepo.all);
  const last = useLiveData(workoutsRepo.table, workoutsRepo.lastBySession);
  const failed = plans.status === 'error' || last.status === 'error';
  const ready = plans.status === 'ready' && last.status === 'ready';
  return {
    status: failed ? ('error' as const) : ready ? ('ready' as const) : ('loading' as const),
    plan: plans.data?.find((plan): plan is LockedPlan => plan.status === 'active'),
    last: last.data ?? {},
    reload: () => Promise.all([plans.reload(), last.reload()]),
  };
}
