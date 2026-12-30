import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import type { Workout } from '@/shared/types/workout';

import { countSets } from './workout';

/** Changes a finished workout, or deletes it after asking. */
export function useCorrection(workout: Workout | null | undefined) {
  const { t } = useTranslation();
  const save = useSave();

  function askToDelete(message = t('history.deleteMessage')) {
    if (!workout) return;
    Alert.alert(t('history.delete'), message, [
      { text: t('train.cancel'), style: 'cancel' },
      {
        text: t('history.delete'),
        style: 'destructive',
        onPress: () => void save(() => workoutsRepo.correct(workout._id, () => null)),
      },
    ]);
  }

  /** Returns whether it was saved. A change that leaves no sets offers to delete the workout. */
  async function correct(edit: (workout: Workout) => Workout) {
    if (!workout) return false;
    if (countSets(edit(workout)) === 0) {
      askToDelete(t('history.lastSet'));
      return false;
    }
    return save(() => workoutsRepo.correct(workout._id, edit));
  }

  return { correct, askToDelete: () => askToDelete() };
}
