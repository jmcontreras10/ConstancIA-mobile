import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useToday } from '@/shared/dates/useToday';
import { useExercises } from '@/shared/exercises/useExercises';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { BackToTrain } from './BackToTrain';
import { ExerciseLog } from './ExerciseLog';
import type { Method } from './setDraft';
import { useWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { exerciseToOpen, removeExercise } from './workout';

/** The workout in progress, one exercise at a time. */
export function WorkoutScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const save = useSave();
  const today = useToday();
  const texts = useWorkoutTexts();
  const { exercise: chosen } = useLocalSearchParams<{ exercise?: string }>();
  const { status, data: workout, reload } = useWorkout();
  const list = useExercises();
  // What was chosen for exercises with no sets yet, kept while moving between them.
  const [methods, setMethods] = useState<Record<string, Method>>({});

  const close = () => (router.canGoBack() ? router.back() : router.replace('/train'));

  if (status === 'ready' && !workout) return <BackToTrain />;

  const done = workout?.exercises ?? [];
  const nameOf = (id: string) => list.exercises.find((each) => each.id === id)?.name ?? '';
  const asked = done.findIndex((each) => each.exerciseId === chosen);
  const index =
    asked >= 0 || !workout
      ? asked
      : done.findIndex((each) => each.exerciseId === exerciseToOpen(workout));
  const current = done.at(index);
  const previous = index > 0 ? done[index - 1] : undefined;
  const next = done[index + 1];
  const listed = list.exercises.find((each) => each.id === current?.exerciseId);

  const goTo = (exercise: string) => router.setParams({ exercise });
  const add = () => router.navigate('/workout/add');

  function showOptions(id: string, hasSets: boolean) {
    const remove = () =>
      void save(() => workoutsRepo.change((latest) => removeExercise(latest, id)));
    const cancel = { text: t('train.cancel'), style: 'cancel' } as const;

    Alert.alert(nameOf(id), undefined, [
      {
        text: t('workout.details'),
        onPress: () => router.navigate({ pathname: '/exercises/[id]', params: { id } }),
      },
      {
        text: t('workout.remove'),
        style: 'destructive',
        onPress: () =>
          hasSets
            ? Alert.alert(t('workout.remove'), t('workout.removeMessage'), [
                cancel,
                { text: t('workout.remove'), style: 'destructive', onPress: remove },
              ])
            : remove(),
      },
      cancel,
    ]);
  }

  const failed = status === 'error' || list.status === 'error';
  const ready = status === 'ready' && list.status === 'ready';

  return (
    <Screen
      title={t('workout.title')}
      onBack={close}
      action={{ title: t('workout.finish'), onPress: () => router.navigate('/workout/finish') }}
      footer={
        ready && current ? (
          <View style={styles.steps}>
            {previous ? (
              <LinkButton
                icon="chevron-back"
                title={nameOf(previous.exerciseId)}
                onPress={() => goTo(previous.exerciseId)}
              />
            ) : (
              <View />
            )}
            {next ? (
              <LinkButton
                icon="chevron-forward"
                iconAtEnd
                title={nameOf(next.exerciseId)}
                onPress={() => goTo(next.exerciseId)}
              />
            ) : (
              // Inside a view it keeps its size, and a long name next to it is cut instead.
              <View>
                <LinkButton icon="add" title={t('workout.add')} onPress={add} />
              </View>
            )}
          </View>
        ) : null
      }
    >
      {failed ? <LoadError onRetry={() => void Promise.all([reload(), list.reload()])} /> : null}
      {ready && workout && workout.date !== today ? (
        <Text style={[styles.text, { color: colors.textMuted }]}>{texts.day(workout.date)}</Text>
      ) : null}
      {ready && !current ? (
        <>
          <Text style={[styles.text, { color: colors.textMuted }]}>{t('workout.empty')}</Text>
          <Button title={t('workout.add')} onPress={add} />
        </>
      ) : null}
      {ready && current ? (
        <>
          <View style={styles.top}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={nameOf(current.exerciseId)}
              accessibilityHint={t('workout.exercises')}
              onPress={() =>
                router.navigate({
                  pathname: '/workout/exercises',
                  params: { exercise: current.exerciseId },
                })
              }
              style={({ pressed }) => [styles.selector, pressed && styles.pressed]}
            >
              <View style={styles.name}>
                <Text style={[styles.heading, { color: colors.text }]}>
                  {nameOf(current.exerciseId)}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.accent} />
              </View>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {t('workout.position', { number: index + 1, total: done.length })}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('workout.options')}
              hitSlop={spacing.md}
              onPress={() => showOptions(current.exerciseId, current.sets.length > 0)}
            >
              <Ionicons name="ellipsis-horizontal" size={24} color={colors.accent} />
            </Pressable>
          </View>
          {/* Each exercise has its own boxes, so nothing typed for one ends up in another. */}
          <ExerciseLog
            key={current.exerciseId}
            done={current}
            timed={listed?.timed ?? false}
            chosenMethod={methods[current.exerciseId]}
            onChooseMethod={(method) =>
              setMethods((all) => ({ ...all, [current.exerciseId]: method }))
            }
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  small: { fontSize: fontSizes.small },
  heading: { flexShrink: 1, fontSize: fontSizes.title, fontWeight: '700' },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  selector: { flex: 1, minHeight: 48 },
  name: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pressed: { opacity: 0.6 },
  steps: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.lg,
    paddingVertical: spacing.sm,
  },
});
