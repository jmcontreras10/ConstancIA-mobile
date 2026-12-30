import { useIsFocused, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/shared/components/Button';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useExercises } from '@/shared/exercises/useExercises';

import { BackTo } from '@/shared/components/BackTo';
import { ExerciseLog } from './ExerciseLog';
import type { SetFormHandle } from './SetForm';
import { sessionItems } from './session';
import { useCorrection } from './useCorrection';
import { useSessions } from './useSessions';
import { useFinishedWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { useWorkoutView } from './useWorkoutView';
import { WorkoutPicker } from './WorkoutPicker';

/** Corrects an exercise of a finished workout, or adds one that was forgotten. */
export function PastExerciseScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const focused = useIsFocused();
  const texts = useWorkoutTexts();
  const { id, add } = useLocalSearchParams<{ id: string; add?: string }>();
  const { exercise, filter, open, chooseAgain } = useWorkoutView();
  const { status, data: workout, reload } = useFinishedWorkout(id);
  const { correct } = useCorrection(workout);
  const sessions = useSessions();
  const session = sessions.sessionOf(workout);
  const item =
    session && workout
      ? sessionItems(session, workout).find(({ exerciseId }) => exerciseId === exercise)
      : undefined;
  const list = useExercises();
  const form = useRef<SetFormHandle>(null);

  const done = workout?.exercises.find(({ exerciseId }) => exerciseId === exercise);
  // One being added can still be changed for another, as while training.
  const choosing = Boolean(add && workout && exercise && !done);
  usePreventRemove(focused && choosing, chooseAgain);

  if (status === 'ready' && !workout) return <BackTo href="/history" />;

  const leave = () =>
    router.canGoBack()
      ? router.back()
      : router.replace({ pathname: '/history/[id]', params: { id } });
  const title = workout?.name ?? session?.name ?? t('history.workout');
  const listed = list.exercises.find((each) => each.id === exercise);

  /** A set that is written but not saved is saved too, so it is never lost. */
  async function finish() {
    if ((await form.current?.saveWritten()) ?? true) leave();
  }

  if ([status, list.status, sessions.status].includes('error')) {
    return (
      <Screen title={title} onBack={leave}>
        <LoadError onRetry={() => void Promise.all([reload(), list.reload(), sessions.reload()])} />
      </Screen>
    );
  }

  if (!exercise) {
    return (
      <Screen
        key="picker"
        title={t('workout.add')}
        subtitle={workout ? texts.day(workout.date) : undefined}
        backTitle={title}
        onBack={leave}
      >
        <WorkoutPicker workout={workout} start={filter} onPick={open} />
      </Screen>
    );
  }

  return (
    <Screen
      key={exercise}
      title={listed?.name ?? ''}
      subtitle={[workout && texts.day(workout.date), workout && !done && t('workout.notAdded')]
        .filter(Boolean)
        .join(' · ')}
      backTitle={choosing ? t('workout.exercises') : title}
      onBack={choosing ? chooseAgain : leave}
      footer={
        done ? (
          <Button
            secondary
            icon="checkmark"
            title={t('workout.finishExercise')}
            onPress={() => void finish()}
          />
        ) : null
      }
    >
      {workout && list.status === 'ready' && sessions.status === 'ready' ? (
        <ExerciseLog
          exerciseId={exercise}
          done={done}
          timed={listed?.timed ?? false}
          planned={item?.planned}
          replaces={done?.replacesExerciseId}
          formRef={form}
          change={correct}
        />
      ) : null}
    </Screen>
  );
}
