import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { Field } from '@/shared/components/Field';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { TextBox } from '@/shared/components/TextBox';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { workoutTextLimits } from '@/shared/types/workout';

import { BackToTrain } from './BackToTrain';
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
  const [name, setName] = useState('');
  const [note, setNote] = useState('');

  async function onFinish() {
    const now = new Date();
    await save(() => workoutsRepo.change((latest) => finishWorkout(latest, now, { name, note })));
  }

  const sets = workout ? countSets(workout) : 0;
  if (status === 'ready' && sets === 0) return <BackToTrain />;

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
          <Field label={t('workout.name')}>
            <TextBox
              accessibilityLabel={t('workout.name')}
              value={name}
              onChangeText={setName}
              maxLength={workoutTextLimits.name}
            />
          </Field>
          <Field label={t('workout.note')}>
            <TextBox
              multiline
              accessibilityLabel={t('workout.note')}
              value={note}
              onChangeText={setNote}
              maxLength={workoutTextLimits.note}
            />
          </Field>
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
