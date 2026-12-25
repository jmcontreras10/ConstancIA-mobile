import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/shared/components/Screen';
import { ExercisePicker } from '@/shared/exercises/ExercisePicker';

export function ExerciseListScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen
      title={t('exercises.title')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/plan'))}
      action={{
        icon: 'add',
        label: t('exercises.new'),
        onPress: () => router.navigate('/exercises/form'),
      }}
    >
      <ExercisePicker
        onPick={({ id }) => router.navigate({ pathname: '/exercises/[id]', params: { id } })}
        onCreate={(name, group) =>
          router.navigate({
            pathname: '/exercises/form',
            params: { name, ...(group && { group }) },
          })
        }
      />
    </Screen>
  );
}
