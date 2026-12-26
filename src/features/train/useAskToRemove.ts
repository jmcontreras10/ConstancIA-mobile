import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

/** Asks before removing an exercise with its sets. */
export function useAskToRemove(onRemove: (exerciseId: string) => void) {
  const { t } = useTranslation();

  return (id: string, name: string) =>
    Alert.alert(t('workout.removeTitle', { name }), t('workout.removeMessage'), [
      { text: t('train.cancel'), style: 'cancel' },
      { text: t('workout.remove'), style: 'destructive', onPress: () => onRemove(id) },
    ]);
}
