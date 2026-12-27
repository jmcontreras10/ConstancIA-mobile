import { useCallback } from 'react';

import type { LocalDay } from '@/shared/dates/localDay';
import { photosRepo } from '@/shared/repositories/photosRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';

import { firstOfMonth } from './measurements';

/** The photos between two days, always up to date. */
function usePhotos(from: LocalDay, to: LocalDay) {
  const read = useCallback(() => photosRepo.between(from, to), [from, to]);
  return useLiveData(photosRepo.table, read);
}

export const useMonthPhotos = (today: LocalDay) => usePhotos(firstOfMonth(today), today);
export const useDayPhotos = (day: LocalDay) => usePhotos(day, day);
