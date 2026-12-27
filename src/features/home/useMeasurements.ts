import { useCallback } from 'react';

import type { LocalDay } from '@/shared/dates/localDay';
import { measurementsRepo } from '@/shared/repositories/measurementsRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';

import { firstOfMonth } from './measurements';

/** What was measured in the month of a day, up to it, always up to date. */
export function useMonthMeasurements(today: LocalDay) {
  const read = useCallback(() => measurementsRepo.between(firstOfMonth(today), today), [today]);
  return useLiveData(measurementsRepo.table, read);
}

/** What the form needs to open: the values of the day, and the unit last used for each one. */
export function useMeasurementFormData(day: LocalDay) {
  const read = useCallback(async () => {
    const [saved, lastUnits] = await Promise.all([
      measurementsRepo.get(day),
      measurementsRepo.lastUnits(),
    ]);
    return { saved, lastUnits };
  }, [day]);
  return useLiveData(measurementsRepo.table, read);
}
