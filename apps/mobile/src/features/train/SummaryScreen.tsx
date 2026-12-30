import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';

import { BackTo } from '@/shared/components/BackTo';
import { useSessions } from './useSessions';
import { useFinishedWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { WorkoutResult } from './WorkoutResult';

/** What was achieved, right after saving a workout. */
export function SummaryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const texts = useWorkoutTexts();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, data: workout, reload } = useFinishedWorkout(id);
  const { sessionOf } = useSessions();
  const leave = () => router.dismissTo('/train');

  if (status === 'ready' && !workout) return <BackTo href="/train" />;

  return (
    <Screen
      title={t('result.title')}
      subtitle={
        workout
          ? [workout.name ?? sessionOf(workout)?.name, texts.day(workout.date)]
              .filter(Boolean)
              .join(' · ')
          : undefined
      }
      backTitle={t('tabs.train')}
      onBack={leave}
      footer={<Button title={t('result.done')} onPress={leave} />}
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {workout ? (
        <>
          <WorkoutResult workout={workout} />
          {workout.finishedAt ? (
            <View style={styles.correct}>
              <LinkButton
                icon="pencil"
                title={t('result.correctTime')}
                onPress={() =>
                  router.navigate({ pathname: '/history/[id]/details', params: { id } })
                }
              />
            </View>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  correct: { alignItems: 'center' },
});
