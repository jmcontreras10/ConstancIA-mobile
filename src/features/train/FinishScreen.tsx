import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { Field } from '@/shared/components/Field';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { TextBox } from '@/shared/components/TextBox';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { fontSizes } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { workoutTextLimits } from '@/shared/types/workout';

import { BackToTrain } from './BackToTrain';
import { useDiscard } from './useDiscard';
import { useWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { countSets, finishWorkout } from './workout';

/** Nothing here is required: the workout is saved with whatever it has. */
export function FinishScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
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

  if (status === 'ready' && !workout) return <BackToTrain />;

  const sets = workout ? countSets(workout) : 0;
  const leftOut = workout?.exercises.some((each) => each.sets.length === 0);

  return (
    <Screen
      title={t('workout.finish')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/workout'))}
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {workout ? (
        <Text style={[styles.text, { color: colors.textMuted }]}>
          {sets === 0
            ? t('workout.nothing')
            : [`${texts.day(workout.date)} · ${texts.sets(sets)}`, leftOut && t('workout.leftOut')]
                .filter(Boolean)
                .join('\n')}
        </Text>
      ) : null}
      {sets > 0 ? (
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
          <Button title={t('workout.finish')} onPress={() => void onFinish()} />
        </>
      ) : null}
      <View style={styles.discard}>
        <LinkButton destructive title={t('train.discard')} onPress={discard} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  discard: { alignItems: 'center' },
});
