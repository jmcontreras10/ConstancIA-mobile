import { useCallback } from 'react';

import { profileRepo } from '@/shared/repositories/profileRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { units } from '@/shared/types/quantity';

/** The workout in progress, always up to date. */
export function useWorkout() {
  return useLiveData(workoutsRepo.table, workoutsRepo.inProgress);
}

/** What its boxes suggest: what was done the last time, and the preferred unit. */
export function useLastTime(exerciseId: string) {
  const read = useCallback(async () => {
    const [last, profile] = await Promise.all([workoutsRepo.lastOf(exerciseId), profileRepo.get()]);
    return { last, preferredUnit: profile?.preferredUnits.weight ?? units.weight[0] };
  }, [exerciseId]);
  return useLiveData(workoutsRepo.table, read);
}
