import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { DateInput } from '@/shared/components/DateInput';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { addDays, type LocalDay, toLocalDay } from '@/shared/dates/localDay';
import { useToday } from '@/shared/dates/useToday';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { oldestLogDay } from '@/shared/types/dailyLog';
import type { Workout } from '@/shared/types/workout';

import { useDiscard } from './useDiscard';
import { useWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { countSets, finishWorkout } from './workout';

export function TrainScreen() {
  const { t } = useTranslation();
  const { status, data: workout, reload } = useWorkout();
  const router = useRouter();
  // One with no sets has nothing to continue: the next one takes its place.
  const unfinished = workout && countSets(workout) > 0 ? workout : null;

  return (
    <Screen title={t('tabs.train')}>
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {status === 'ready' ? unfinished ? <Unfinished workout={unfinished} /> : <Start /> : null}
      <Button
        secondary
        icon="time-outline"
        title={t('train.history')}
        onPress={() => router.navigate('/history')}
      />
    </Screen>
  );
}

function Start() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const save = useSave();
  const today = useToday();
  const [earlier, setEarlier] = useState<LocalDay | null>(null);

  async function start(day: LocalDay) {
    if (await save(() => workoutsRepo.start(day, () => null))) router.navigate('/workout');
  }

  return (
    <>
      <Text style={[styles.text, { color: colors.textMuted }]}>{t('train.intro')}</Text>
      <Button title={t('train.start')} onPress={() => void start(toLocalDay(new Date()))} />
      {earlier ? (
        <View style={styles.earlier}>
          <DateInput
            label={t('train.earlierDay')}
            value={earlier}
            onChange={setEarlier}
            min={oldestLogDay}
            max={addDays(today, -1)}
            startOn={earlier}
          />
          <Button secondary title={t('train.startEarlier')} onPress={() => void start(earlier)} />
        </View>
      ) : (
        <Button
          secondary
          title={t('train.earlier')}
          onPress={() => setEarlier(addDays(today, -1))}
        />
      )}
    </>
  );
}

/** It never gets in the way: it can be closed as it is, without opening it. */
function Unfinished({ workout }: { workout: Workout }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const save = useSave();
  const discard = useDiscard();
  const texts = useWorkoutTexts();

  async function finishAndStart() {
    const now = new Date();
    const saved = await save(() =>
      workoutsRepo.start(toLocalDay(now), (current) => finishWorkout(current, now)),
    );
    if (saved) router.navigate('/workout');
  }

  return (
    <>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.heading, { color: colors.text }]}>{t('train.unfinished')}</Text>
        <Text style={[styles.text, { color: colors.textMuted }]}>
          {`${texts.day(workout.date)} · ${texts.sets(countSets(workout))}`}
        </Text>
      </View>
      <Button title={t('train.continue')} onPress={() => router.navigate('/workout')} />
      <Button secondary title={t('train.finishAndStart')} onPress={() => void finishAndStart()} />
      <View style={styles.discard}>
        <LinkButton destructive title={t('train.discard')} onPress={discard} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  heading: { fontSize: fontSizes.heading, fontWeight: '700' },
  earlier: { gap: spacing.md },
  card: { gap: spacing.xs, padding: spacing.md, borderRadius: radii.md },
  discard: { alignItems: 'center' },
});
