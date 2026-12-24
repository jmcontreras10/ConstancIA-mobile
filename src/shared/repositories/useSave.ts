import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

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
