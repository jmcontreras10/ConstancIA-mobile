import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';

/** Deletes the workout in progress, after asking. */
export function useDiscard() {
  const { t } = useTranslation();
  const save = useSave();

  return () =>
    Alert.alert(t('train.discard'), t('train.discardMessage'), [
      { text: t('train.cancel'), style: 'cancel' },
      {
        text: t('train.discard'),
        style: 'destructive',
        onPress: () => void save(() => workoutsRepo.change(() => null)),
      },
    ]);
}
