import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { BackTo } from '@/shared/components/BackTo';
import { DoneExercises } from './DoneExercises';
import { PlannedExercises } from './PlannedExercises';
import { sessionItems } from './session';
import { ungroupDone } from './superset';
import { useCorrection } from './useCorrection';
import { useSessions } from './useSessions';
import { useFinishedWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { removeExercise } from './workout';
import { WorkoutResult } from './WorkoutResult';

/** A finished workout, where everything can be corrected. */
export function PastWorkoutScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const texts = useWorkoutTexts();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, data: workout, reload } = useFinishedWorkout(id);
  const sessions = useSessions();
  const session = sessions.sessionOf(workout);
  const { correct, askToDelete } = useCorrection(workout);

  if (status === 'ready' && !workout) return <BackTo href="/history" />;

  const openExercise = (params: { exercise: string } | { add: string }) =>
    router.navigate({ pathname: '/history/[id]/exercise', params: { id, ...params } });

  const remove = (exercise: string) => void correct((latest) => removeExercise(latest, exercise));

  return (
    <Screen
      title={workout?.name ?? session?.name ?? t('history.workout')}
      subtitle={workout ? texts.about(workout, workout.name ? session : null) : undefined}
      backTitle={t('history.title')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/history'))}
    >
      {status === 'error' || sessions.status === 'error' ? (
        <LoadError onRetry={() => void Promise.all([reload(), sessions.reload()])} />
      ) : null}
      {workout && sessions.status === 'ready' ? (
        <>
          <WorkoutResult workout={workout} />
          {workout.note ? (
            <Text style={[styles.text, { color: colors.text }]}>{workout.note}</Text>
          ) : null}
          {session ? (
            <PlannedExercises
              items={sessionItems(session, workout)}
              onOpen={(exercise) => openExercise({ exercise })}
              onRemove={remove}
            />
          ) : (
            <DoneExercises
              exercises={workout.exercises}
              comments
              describe={texts.allSets}
              onOpen={(exercise) => openExercise({ exercise })}
              onRemove={remove}
              onGroup={() => router.navigate({ pathname: '/history/[id]/group', params: { id } })}
              onUngroup={(group) => void correct((latest) => ungroupDone(latest, group))}
            />
          )}
          <View style={styles.actions}>
            <Button
              secondary
              icon="add"
              title={t('workout.add')}
              onPress={() => openExercise({ add: '1' })}
            />
            <Button
              secondary
              icon="pencil"
              title={t(workout.finishedAt ? 'history.edit' : 'history.editNoTime')}
              onPress={() => router.navigate({ pathname: '/history/[id]/details', params: { id } })}
            />
            <View style={styles.delete}>
              <LinkButton destructive title={t('history.delete')} onPress={askToDelete} />
            </View>
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  actions: { gap: spacing.md },
  delete: { alignItems: 'center' },
});
