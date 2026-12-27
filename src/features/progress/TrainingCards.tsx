import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { useExercises } from '@/shared/exercises/useExercises';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Profile } from '@/shared/types/profile';
import type { Workout } from '@/shared/types/workout';

import { Card } from './Card';
import { MiniChart } from './Chart';
import { ProgressBar } from './ProgressBar';
import { type About, fittedAxis, zeroAxis } from './reports';
import {
  bestValue,
  type DoneExercise,
  doneExercises,
  exerciseReport,
  totalOf,
  totals,
  totalsReport,
  weeklyAverage,
  whaleOfMonth,
} from './training';
import { useWorkouts } from './useProgress';
import { useReportTexts } from './useReportTexts';
import { useWhaleTexts } from './useWhaleTexts';

const isNumber = (value: number | null) => value !== null;

/** The reports of what is logged in Train. */
export function TrainingCards({ profile, period, today }: About & { profile: Profile }) {
  const { t } = useTranslation();
  const workouts = useWorkouts();
  const list = useExercises();

  if (workouts.status === 'error' || list.status === 'error')
    return <LoadError onRetry={() => void Promise.all([workouts.reload(), list.reload()])} />;
  if (!workouts.data || list.status !== 'ready') return null;

  const done = doneExercises(workouts.data);
  const about = { profile, period, today };
  return (
    <>
      <WhaleCard workouts={workouts.data} {...about} />
      <ExerciseCard done={done} names={list.exercises} {...about} />
      <Card
        name={t('progress.records')}
        value={done.length > 0 ? t('progress.recordCount', { count: done.length }) : null}
        toLog={t('progress.toLog.records')}
        href="/progress/records"
      >
        <Icon name="trophy-outline" />
      </Card>
      <TotalCards workouts={workouts.data} {...about} />
      <Card
        name={t('history.title')}
        value={
          workouts.data.length > 0
            ? t('progress.workoutCount', { count: workouts.data.length })
            : null
        }
        toLog={t('history.empty')}
        href={{ pathname: '/history', params: { from: 'progress' } }}
      >
        <Icon name="list-outline" />
      </Card>
    </>
  );
}

type Props = About & { profile: Profile };

function Icon({ name }: { name: ComponentProps<typeof Ionicons>['name'] }) {
  const { colors } = useTheme();
  return <Ionicons name={name} size={24} color={colors.accent} />;
}

function WhaleCard({ workouts, profile, today }: Props & { workouts: Workout[] }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const whale = whaleOfMonth(workouts, profile.preferredUnits.weight, today);
  const { title, next } = useWhaleTexts()(whale);

  return (
    <Card
      name={t('progress.whale')}
      value={title}
      detail={next}
      href="/progress/whale"
      below={
        <View style={styles.whale}>
          <ProgressBar done={whale.lifted.value / whale.goal.value} />
          {next ? <Text style={[styles.small, { color: colors.textMuted }]}>{next}</Text> : null}
        </View>
      }
    />
  );
}

/** The last exercise done that has something to show in the period. */
function ExerciseCard(
  props: Props & { done: DoneExercise[]; names: { id: string; name: string }[] },
) {
  const { done, names, profile, period, today } = props;
  const { t } = useTranslation();
  const texts = useReportTexts();
  const unit = profile.preferredUnits.weight;

  const shown = done
    .map((each) => ({ ...each, days: exerciseReport(each.bests, period, today) }))
    .find(({ days }) => days.some(({ best }) => best));
  const values = shown?.days.map(({ best }) => best && bestValue(best, unit)) ?? [];
  const latest = shown?.days.findLast(({ best }) => best)?.best;
  const name = names.find(({ id }) => id === shown?.exerciseId)?.name ?? '';

  return (
    <Card
      name={t('progress.exercise')}
      value={latest ? `${name} ${texts.best(latest, unit)}` : null}
      toLog={t('progress.toLog.exercise')}
      href={{
        pathname: '/progress/exercise',
        params: { period, ...(shown && { exercise: shown.exerciseId }) },
      }}
    >
      <MiniChart series={[{ values, look: 'line' }]} axis={fittedAxis(values.filter(isNumber))} />
    </Card>
  );
}

function TotalCards({ workouts, profile, period, today }: Props & { workouts: Workout[] }) {
  const { t } = useTranslation();
  const texts = useReportTexts();
  const unit = profile.preferredUnits.weight;

  return totals.map((metric) => {
    const bars = totalsReport(workouts, totalOf(metric, unit), period, today);
    const average = weeklyAverage(bars, period);
    const values = bars.map(({ value }) => value);
    return (
      <Card
        key={metric}
        name={texts.names[metric]}
        value={average === null ? null : texts.total(metric, average, unit)}
        toLog={t(`progress.toLog.${metric}`)}
        href={{ pathname: '/progress/[metric]', params: { metric, period } }}
      >
        <MiniChart series={[{ values, look: 'bars' }]} axis={zeroAxis(values.filter(isNumber))} />
      </Card>
    );
  });
}

const styles = StyleSheet.create({
  whale: { gap: spacing.sm, marginTop: spacing.xs },
  small: { fontSize: fontSizes.small },
});
