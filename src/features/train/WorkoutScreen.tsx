import { DrawerActions } from 'expo-router/react-navigation';
import { useIsFocused, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useToday } from '@/shared/dates/useToday';
import { ExercisePicker } from '@/shared/exercises/ExercisePicker';
import { useExercises } from '@/shared/exercises/useExercises';

import { BackToTrain } from './BackToTrain';
import { ExerciseLog } from './ExerciseLog';
import type { SetFormHandle } from './SetForm';
import { useWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { useWorkoutView } from './useWorkoutView';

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
  const form = useRef<SetFormHandle>(null);

  const done = workout?.exercises.find(({ exerciseId }) => exerciseId === exercise);
  const toPicker = done ? chooseNext : chooseAgain;
  // The phone's own way to go back does the same as the arrow.
  usePreventRemove(focused && Boolean(workout && exercise), toPicker);

  const marks = useMemo(
    () =>
      Object.fromEntries(
        (workout?.exercises ?? []).map(({ exerciseId, sets }) => [
          exerciseId,
          t('train.sets', { count: sets.length }),
        ]),
      ),
    [workout, t],
  );

  if (status === 'ready' && !workout) return <BackToTrain />;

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
        <ExercisePicker
          start={filter}
          marks={marks}
          onPick={({ id }, used) => open(id, used)}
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
        />
      ) : null}
    </Screen>
  );
}
