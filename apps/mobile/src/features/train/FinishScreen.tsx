import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';

import { BackTo } from '@/shared/components/BackTo';
import { NameAndNote } from './NameAndNote';
import { useDiscard } from './useDiscard';
import { useWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { countSets, finishWorkout } from './workout';

/** Nothing here is required: the workout is saved with whatever it has. */
export function FinishScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const save = useSave();
  const discard = useDiscard();
  const texts = useWorkoutTexts();
  const { status, data: workout, reload } = useWorkout();
  const [labels, setLabels] = useState({ name: '', note: '' });
  // Once saved it is no longer in progress, and its summary comes next.
  const [saving, setSaving] = useState(false);

  async function onFinish() {
    if (!workout) return;
    const now = new Date();
    setSaving(true);
    const saved = await save(() =>
      workoutsRepo.change((latest) => finishWorkout(latest, now, labels)),
    );
    if (saved) router.replace({ pathname: '/workout/summary', params: { id: workout._id } });
    else setSaving(false);
  }

  const sets = workout ? countSets(workout) : 0;
  if (status === 'ready' && sets === 0) return saving ? null : <BackTo href="/train" />;

  return (
    <Screen
      title={t('workout.finish')}
      subtitle={
        workout
          ? [
              texts.day(workout.date),
              t('workout.count', { count: workout.exercises.length }),
              texts.sets(sets),
            ].join(' · ')
          : undefined
      }
      backTitle={t('workout.keepGoing')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/train'))}
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {workout ? (
        <>
          <NameAndNote value={labels} onChange={setLabels} />
          <Button title={t('workout.save')} onPress={() => void onFinish()} />
          <View style={styles.discard}>
            <LinkButton destructive title={t('train.discard')} onPress={discard} />
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  discard: { alignItems: 'center' },
});
