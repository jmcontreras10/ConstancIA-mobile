import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { PeriodSelector } from '@/shared/components/PeriodSelector';
import { Screen } from '@/shared/components/Screen';
import { periods } from '@/shared/dates/period';
import { useToday } from '@/shared/dates/useToday';
import { useExercises } from '@/shared/exercises/useExercises';
import { useProfile } from '@/shared/profile/useProfile';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Profile } from '@/shared/types/profile';
import { units } from '@/shared/types/quantity';

import { Chart } from './Chart';
import { Empty, UnitSwitch } from './ReportParts';
import { type About, fittedAxis, timeStep } from './reports';
import { bestValue, type DoneExercise, doneExercises, exerciseReport } from './training';
import { useWorkouts } from './useProgress';
import { useReportTexts } from './useReportTexts';

/** The heaviest weight of an exercise over time, or the longest duration. */
export function ExerciseReportScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const today = useToday();
  const params = useLocalSearchParams<{ exercise?: string; period?: string }>();
  const { data: profile } = useProfile();
  const workouts = useWorkouts();
  const list = useExercises();
  const [period, setPeriod] = useState(
    () => periods.find((each) => each === params.period) ?? 'month',
  );

  function body() {
    if (workouts.status === 'error' || list.status === 'error')
      return <LoadError onRetry={() => void Promise.all([workouts.reload(), list.reload()])} />;
    if (!profile || !workouts.data || list.status !== 'ready') return null;

    const done = doneExercises(workouts.data);
    const exercise = done.find(({ exerciseId }) => exerciseId === params.exercise) ?? done[0];
    if (!exercise) return <Empty toLog={t('progress.toLog.exercise')} />;
    const name = list.exercises.find(({ id }) => id === exercise.exerciseId)?.name ?? '';
    return (
      <>
        <ExerciseBox name={name} onPress={() => router.navigate('/progress/exercises')} />
        <ExerciseReport
          exercise={exercise}
          name={name}
          profile={profile}
          period={period}
          today={today}
        />
        <LinkButton
          icon="time-outline"
          title={t('history.exerciseTitle', { name })}
          onPress={() =>
            router.navigate({
              pathname: '/workout/exercise-history',
              params: { exercise: exercise.exerciseId },
            })
          }
        />
      </>
    );
  }

  return (
    <Screen
      title={t('progress.exercise')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress'))}
    >
      <PeriodSelector selected={period} onSelect={setPeriod} />
      {body()}
    </Screen>
  );
}

/** The exercise that is shown. Tapping it opens the list to choose another. */
function ExerciseBox({ name, onPress }: { name: string; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('progress.chooseExercise')}
      accessibilityValue={{ text: name }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.box,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
      <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

/** Such as 1:30. The axis has no room for more. */
const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function ExerciseReport(props: About & { exercise: DoneExercise; name: string; profile: Profile }) {
  const { exercise, name, profile, period, today } = props;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const texts = useReportTexts();
  const [unit, setUnit] = useState(profile.preferredUnits.weight);

  const { timed } = exercise;
  const days = exerciseReport(exercise.bests, period, today);
  const values = days.map(({ best }) => best && bestValue(best, unit));
  const present = values.filter((value) => value !== null);

  return (
    <>
      {timed ? null : <UnitSwitch options={units.weight} selected={unit} onSelect={setUnit} />}
      {present.length === 0 ? (
        <Empty toLog={t('progress.toLog.exercise')} />
      ) : (
        <View style={styles.report}>
          <Chart
            key={`${exercise.exerciseId} ${period}`}
            label={name}
            slots={days}
            series={[{ values, look: 'line', marked: true }]}
            axis={fittedAxis(present, timed ? timeStep : undefined)}
            tickText={timed ? clock : texts.tick}
            describe={(index) => ({
              value: texts.bestSet(days[index].best!, unit),
              date: texts.date(days[index]),
            })}
          />
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {t(timed ? 'progress.longest' : 'progress.heaviest')}
          </Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.md,
  },
  pressed: { opacity: 0.6 },
  name: { flex: 1, fontSize: fontSizes.body, fontWeight: '600' },
  report: { gap: spacing.md },
  small: { fontSize: fontSizes.small },
});
