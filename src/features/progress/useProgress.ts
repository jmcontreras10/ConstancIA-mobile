import { toLocalDay } from '@/shared/dates/localDay';
import { dailyLogsRepo } from '@/shared/repositories/dailyLogsRepo';
import { measurementsRepo } from '@/shared/repositories/measurementsRepo';
import { photosRepo } from '@/shared/repositories/photosRepo';
import { plansRepo } from '@/shared/repositories/plansRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { oldestLogDay } from '@/shared/types/dailyLog';

const everything = () => [oldestLogDay, toLocalDay(new Date())] as const;
const allLogs = () => dailyLogsRepo.between(...everything());
const allMeasured = () => measurementsRepo.between(...everything());
const allPhotos = () => photosRepo.between(...everything());
const activeGoals = async () =>
  (await plansRepo.all()).find(({ status }) => status === 'active')?.goals;

// Everything ever logged, from oldest to newest and always up to date.
export const useLogs = () => useLiveData(dailyLogsRepo.table, allLogs);
export const useMeasured = () => useLiveData(measurementsRepo.table, allMeasured);
export const usePhotos = () => useLiveData(photosRepo.table, allPhotos);

/** The goals of the active plan. Undefined when it has none, or there is no plan. */
export const useActiveGoals = () => useLiveData(plansRepo.table, activeGoals);

/** Every finished workout, from the newest to the oldest. */
export const useWorkouts = () => useLiveData(workoutsRepo.table, workoutsRepo.finished);
