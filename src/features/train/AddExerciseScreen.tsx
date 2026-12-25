import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/shared/components/Screen';
import { ExercisePicker } from '@/shared/exercises/ExercisePicker';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';

import { addExercise } from './workout';

export function AddExerciseScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const save = useSave();

  async function onPick(id: string) {
    const saved = await save(async () => {
      const last = await workoutsRepo.lastOf(id);
      await workoutsRepo.change((workout) => addExercise(workout, id, last?.perSide ?? false));
    });
    if (saved) router.dismissTo({ pathname: '/workout', params: { exercise: id } });
  }

  return (
    <Screen
      title={t('workout.add')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/workout'))}
    >
      <ExercisePicker
        onPick={({ id }) => void onPick(id)}
        onDetails={({ id }) => router.navigate({ pathname: '/exercises/[id]', params: { id } })}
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
