import { DrawerActions } from 'expo-router/react-navigation';
import { useIsFocused, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useToday } from '@/shared/dates/useToday';
import { useExercises } from '@/shared/exercises/useExercises';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';

import { BackTo } from '@/shared/components/BackTo';
import { ExerciseLog } from './ExerciseLog';
import type { SetFormHandle } from './SetForm';
import { useWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { useWorkoutView } from './useWorkoutView';
import { WorkoutPicker } from './WorkoutPicker';

/**
 * The workout in progress. The picker is its main screen: each exercise opens from it and goes
 * back to it. An exercise is part of the workout from its first set, so until then there is
 * nothing to undo.
 */
export function WorkoutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const focused = useIsFocused();
  const today = useToday();
  const texts = useWorkoutTexts();
  const { exercise, filter, open, chooseAgain, chooseNext } = useWorkoutView();
  const { status, data: workout, reload } = useWorkout();
  const list = useExercises();
  const save = useSave();
  const form = useRef<SetFormHandle>(null);

  const done = workout?.exercises.find(({ exerciseId }) => exerciseId === exercise);
  const toPicker = done ? chooseNext : chooseAgain;
  // The phone's own way to go back does the same as the arrow.
  usePreventRemove(focused && Boolean(workout && exercise), toPicker);

  if (status === 'ready' && !workout) return <BackTo href="/train" />;

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/train'));
  const listed = list.exercises.find(({ id }) => id === exercise);
  const count = workout?.exercises.length ?? 0;
  const day = workout && workout.date !== today ? texts.day(workout.date) : null;
  const ready = status === 'ready' && list.status === 'ready';

  /** A set that is written but not saved is saved too, so it is never lost. */
  async function finishExercise() {
    if ((await form.current?.saveWritten()) ?? true) chooseNext();
  }

  function openList() {
    Keyboard.dismiss();
    navigation.dispatch(DrawerActions.openDrawer());
  }

  if (status === 'error' || list.status === 'error') {
    return (
      <Screen title={t('workout.listTitle')} onBack={leave} backTitle={t('tabs.train')}>
        <LoadError onRetry={() => void Promise.all([reload(), list.reload()])} />
      </Screen>
    );
  }

  if (!exercise) {
    return (
      <Screen
        key="picker"
        onBack={leave}
        action={
          count > 0
            ? { title: t('workout.list', { count }), icon: 'menu', onPress: openList }
            : undefined
        }
        title={t('workout.add')}
        subtitle={day ?? undefined}
        backTitle={t('tabs.train')}
      >
        <WorkoutPicker workout={workout} start={filter} onPick={open} />
      </Screen>
    );
  }

  return (
    <Screen
      key={exercise}
      onBack={toPicker}
      title={listed?.name ?? ''}
      subtitle={[day, !done && ready && t('workout.notAdded')].filter(Boolean).join(' · ')}
      backTitle={t('workout.exercises')}
      footer={
        done ? (
          <Button
            secondary
            icon="checkmark"
            title={t('workout.finishExercise')}
            onPress={() => void finishExercise()}
          />
        ) : null
      }
    >
      {ready ? (
        <ExerciseLog
          exerciseId={exercise}
          done={done}
          timed={listed?.timed ?? false}
          formRef={form}
          change={(edit) => save(() => workoutsRepo.change(edit))}
        />
      ) : null}
    </Screen>
  );
}
