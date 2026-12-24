import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { profileRepo } from '@/shared/repositories/profileRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';

/** The saved profile, always up to date. It is null until onboarding is finished. */
export function useProfile() {
  return useLiveData(profileRepo.table, profileRepo.get);
}

/** Runs a save, and tells the user if it failed. Returns whether it worked. */
export function useSave() {
  const { t } = useTranslation();

  return useCallback(
    async (save: () => Promise<void>) => {
      try {
        await save();
        return true;
      } catch {
        Alert.alert(t('errors.saveTitle'), t('errors.saveMessage'));
        return false;
      }
    },
    [t],
  );
}
