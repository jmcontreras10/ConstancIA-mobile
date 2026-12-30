import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { BackTo } from '@/shared/components/BackTo';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { ExercisePicker } from '@/shared/exercises/ExercisePicker';
import { usePickerLinks } from '@/shared/exercises/usePickerLinks';

import { useDraftSession } from './usePlan';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';

/** The exercise picker, with a check on what the session already has. */
export function AddExerciseScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const texts = usePlanTexts();
  const links = usePickerLinks();
  const { id, session: sessionId } = useLocalSearchParams<{ id: string; session: string }>();
  const { status, session, reload } = useDraftSession(id, sessionId);

  if (status === 'ready' && !session) return <BackTo href={`/plans/${id}`} />;

  const sessionHref = `/plans/${id}/session?session=${sessionId}` as const;
  const marks = Object.fromEntries(
    (session?.exercises ?? []).map((exercise) => [exercise.exerciseId, texts.exercise(exercise)]),
  );

  return (
    <Screen
      title={t('workout.add')}
      backTitle={session?.name ?? t('plan.newSession')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace(sessionHref))}
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      <ExercisePicker
        marks={marks}
        onPick={(exercise) =>
          router.navigate({
            pathname: '/plans/[id]/exercise',
            params: { id, session: sessionId, exercise: exercise.id },
          })
        }
        {...links}
      />
    </Screen>
  );
}
