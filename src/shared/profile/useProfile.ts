import { profileRepo } from '@/shared/repositories/profileRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';

/** The saved profile, always up to date. It is null until onboarding is finished. */
export function useProfile() {
  return useLiveData(profileRepo.table, profileRepo.get);
}
