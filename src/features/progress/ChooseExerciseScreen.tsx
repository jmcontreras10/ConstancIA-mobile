import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { ExercisePicker } from '@/shared/exercises/ExercisePicker';
import { usePickerLinks } from '@/shared/exercises/usePickerLinks';

import { doneExercises } from './training';
import { useWorkouts } from './useProgress';

/** The exercise picker, with only the exercises that have something to show. */
export function ChooseExerciseScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { onDetails } = usePickerLinks();
  const { status, data: workouts, reload } = useWorkouts();
  const done = useMemo(
    () => workouts && doneExercises(workouts).map(({ exerciseId }) => exerciseId),
    [workouts],
  );

  return (
    <Screen
      title={t('progress.chooseExercise')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress/exercise'))}
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {done ? (
        <ExercisePicker
          only={done}
          onPick={({ id }) =>
            router.dismissTo({ pathname: '/progress/exercise', params: { exercise: id } })
          }
          onDetails={onDetails}
        />
      ) : null}
    </Screen>
  );
}
