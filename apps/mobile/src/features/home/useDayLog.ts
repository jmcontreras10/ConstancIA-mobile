import { useCallback } from 'react';

import type { LocalDay } from '@/shared/dates/localDay';
import { firstDay, type Period } from '@/shared/dates/period';
import { dailyLogsRepo } from '@/shared/repositories/dailyLogsRepo';
import { profileRepo } from '@/shared/repositories/profileRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';
import { units } from '@/shared/types/quantity';

/** What is saved for a day, always up to date. */
export function useDayLog(day: LocalDay) {
  const read = useCallback(() => dailyLogsRepo.get(day), [day]);
  return useLiveData(dailyLogsRepo.table, read);
}

/** Every day logged in the period that ends today, always up to date. */
export function usePeriodLogs(period: Period, today: LocalDay) {
  const read = useCallback(
    () => dailyLogsRepo.between(firstDay(period, today), today),
    [period, today],
  );
  return useLiveData(dailyLogsRepo.table, read);
}

/** What a form needs to open: the entry of the day, and the unit a new weight starts in. */
export function useLogFormData(day: LocalDay) {
  const read = useCallback(async () => {
    const [log, lastWeight, profile] = await Promise.all([
      dailyLogsRepo.get(day),
      dailyLogsRepo.lastWeight(),
      profileRepo.get(),
    ]);
    const unit = lastWeight?.unit ?? profile?.preferredUnits.weight ?? units.weight[0];
    return { log, unit };
  }, [day]);
  return useLiveData(dailyLogsRepo.table, read);
}
