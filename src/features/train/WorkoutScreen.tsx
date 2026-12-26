import { DrawerActions } from 'expo-router/react-navigation';
import { useIsFocused, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Keyboard, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useToday } from '@/shared/dates/useToday';
import { useExercises } from '@/shared/exercises/useExercises';
import type { PickerFilter } from '@/shared/exercises/ExercisePicker';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Workout } from '@/shared/types/workout';

import { BackTo } from '@/shared/components/BackTo';
import { ExerciseLog } from './ExerciseLog';
import { type SessionItem, sessionItems, setSkipped } from './session';
import { SessionList } from './SessionList';
import type { SetFormHandle } from './SetForm';
import { useSessions } from './useSessions';
import { useWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { useWorkoutView } from './useWorkoutView';
import { removeExercise } from './workout';
import { WorkoutPicker } from './WorkoutPicker';

/**
 * The workout in progress. Its main screen is the picker, or the list of the session when it
 * follows a plan: each exercise opens from it and goes back to it. An exercise is part of the workout from its first set, so until then there is
 * nothing to undo.
 */
export function WorkoutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const focused = useIsFocused();
  const today = useToday();
  const { colors } = useTheme();
  const texts = useWorkoutTexts();
  const view = useWorkoutView();
  const { exercise, picking } = view;
  const { status, data: workout, reload } = useWorkout();
  const sessions = useSessions();
  const list = useExercises();
  const plans = usePlanTexts();
  const save = useSave();
  const form = useRef<SetFormHandle>(null);

  const session = sessions.sessionOf(workout);
  const items = session && workout ? sessionItems(session, workout) : [];
  const done = workout?.exercises.find(({ exerciseId }) => exerciseId === exercise);
  // Until its first set, only the screen knows that it takes the place of another one.
  const replaces =
    done?.replacesExerciseId ?? (!done && view.replaces !== exercise ? view.replaces : undefined);
  const item = replaces
    ? items.find(({ planned }) => planned?.exerciseId === replaces)
    : items.find(({ exerciseId }) => exerciseId === exercise);
  const planned = item?.planned;

  const goBack = !exercise ? view.stopPicking : done ? view.chooseNext : view.chooseAgain;
  // The phone's own way to go back does the same as the arrow.
  usePreventRemove(focused && Boolean(workout && (exercise || picking)), goBack);

  if (status === 'ready' && !workout) return <BackTo href="/train" />;

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/train'));
  const nameOf = (id: string | undefined) => list.exercises.find((each) => each.id === id)?.name;
  const count = workout?.exercises.length ?? 0;
  const day = workout && workout.date !== today ? texts.day(workout.date) : null;
  const all = [{ status, reload }, sessions, list];
  const ready = all.every((each) => each.status === 'ready');
  const change = (edit: (latest: Workout) => Workout) => save(() => workoutsRepo.change(edit));

  /** A set that is written but not saved is saved too, so it is never lost. */
  async function finishExercise() {
    if ((await form.current?.saveWritten()) ?? true) view.chooseNext();
  }

  function openList() {
    Keyboard.dismiss();
    navigation.dispatch(DrawerActions.openDrawer());
  }

  function openItem({ exerciseId, done: saved, skipped }: SessionItem) {
    view.openPlanned(exerciseId, saved?.replacesExerciseId);
    if (skipped) void change((latest) => setSkipped(latest, exerciseId, false));
  }

  function choose(id: string, used: PickerFilter) {
    if (view.replaces && items.some(({ exerciseId }) => exerciseId === id)) {
      Alert.alert(t('workout.alreadyIn', { name: nameOf(id) }), t('workout.chooseOther'));
      return;
    }
    view.open(id, used);
  }

  async function skip(id: string) {
    if (await change((latest) => setSkipped(latest, id, true))) view.chooseNext();
  }

  if (all.some((each) => each.status === 'error')) {
    return (
      <Screen title={t('workout.listTitle')} onBack={leave} backTitle={t('tabs.train')}>
        <LoadError onRetry={() => void Promise.all(all.map((each) => each.reload()))} />
      </Screen>
    );
  }
  // Which main screen it has depends on the plan.
  if (!ready) return <Screen title="">{null}</Screen>;

  if (!exercise && session && !picking) {
    return (
      <Screen
        key="session"
        onBack={leave}
        title={session.name ?? ''}
        subtitle={day ?? undefined}
        backTitle={t('tabs.train')}
        footer={
          count > 0 ? (
            <Button
              title={t('workout.finish')}
              onPress={() => router.navigate('/workout/finish')}
            />
          ) : null
        }
      >
        <SessionList
          items={items}
          onOpen={openItem}
          onRemove={(id) => void change((latest) => removeExercise(latest, id))}
        />
        <Button secondary icon="add" title={t('workout.add')} onPress={() => view.pick()} />
      </Screen>
    );
  }

  if (!exercise) {
    return (
      <Screen
        key="picker"
        onBack={session ? view.stopPicking : leave}
        action={
          count > 0 && !session
            ? { title: t('workout.list', { count }), icon: 'menu', onPress: openList }
            : undefined
        }
        title={
          view.replaces
            ? t('workout.replaceNamed', { name: nameOf(view.replaces) })
            : t('workout.add')
        }
        subtitle={day ?? undefined}
        backTitle={session ? (nameOf(view.replaces) ?? session.name) : t('tabs.train')}
      >
        <WorkoutPicker workout={workout} start={view.filter} onPick={choose} />
      </Screen>
    );
  }

  return (
    <Screen
      key={exercise}
      onBack={goBack}
      title={nameOf(exercise) ?? ''}
      subtitle={[
        day,
        replaces && t('workout.insteadOf', { name: nameOf(replaces) }),
        planned && t('workout.planned', { plan: plans.exercise(planned) }),
        !done && (!planned || replaces) && t('workout.notAdded'),
      ]
        .filter(Boolean)
        .join(' · ')}
      backTitle={session && (done || !picking) ? session.name : t('workout.exercises')}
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
      <ExerciseLog
        exerciseId={exercise}
        done={done}
        timed={list.exercises.find(({ id }) => id === exercise)?.timed ?? false}
        planned={planned}
        replaces={replaces}
        formRef={form}
        change={change}
      />
      {planned && !done && !replaces ? (
        <View style={styles.notToday}>
          <Text style={[styles.text, { color: colors.textMuted }]}>{t('workout.notToday')}</Text>
          <View style={styles.pair}>
            <View style={styles.half}>
              <Button secondary title={t('workout.replace')} onPress={() => view.pick(exercise)} />
            </View>
            <View style={styles.half}>
              <Button secondary title={t('workout.skip')} onPress={() => void skip(exercise)} />
            </View>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  notToday: { gap: spacing.sm },
  pair: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
});
