import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { PeriodSelector } from '@/shared/components/PeriodSelector';
import { Screen } from '@/shared/components/Screen';
import type { LocalDay } from '@/shared/dates/localDay';
import type { Period } from '@/shared/dates/period';
import { useToday } from '@/shared/dates/useToday';
import { useProfile } from '@/shared/profile/useProfile';
import { photosRepo } from '@/shared/repositories/photosRepo';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { DailyLog } from '@/shared/types/dailyLog';
import { type MeasurementDay, measurementTypes } from '@/shared/types/measurement';
import type { Profile } from '@/shared/types/profile';

import { MiniChart } from './Chart';
import { consistencyOf } from './consistency';
import {
  barMetrics,
  barReport,
  fittedAxis,
  periodAverage,
  sizeReport,
  weightReport,
  zeroAxis,
} from './reports';
import { useLogs, useMeasured, usePhotos } from './useProgress';
import { inUnit, useReportTexts } from './useReportTexts';

const isNumber = (value: number | null) => value !== null;

export function ProgressScreen() {
  const { t } = useTranslation();
  const today = useToday();
  const [period, setPeriod] = useState<Period>('month');
  const { data: profile } = useProfile();
  const logs = useLogs();
  const measured = useMeasured();
  const about = { period, today };

  function body() {
    if (logs.status === 'error' || measured.status === 'error')
      return <LoadError onRetry={() => void Promise.all([logs.reload(), measured.reload()])} />;
    if (!profile || !logs.data || !measured.data) return null;
    return (
      <View style={styles.cards}>
        <WeightCard logs={logs.data} profile={profile} {...about} />
        <BarCards logs={logs.data} {...about} />
        <MeasurementsCard measured={measured.data} profile={profile} {...about} />
        <PhotosCard />
        <ConsistencyCard logs={logs.data} today={today} />
      </View>
    );
  }

  return (
    <Screen title={t('tabs.progress')}>
      <PeriodSelector selected={period} onSelect={setPeriod} />
      {body()}
    </Screen>
  );
}

type About = { period: Period; today: LocalDay };

function WeightCard({
  logs,
  profile,
  period,
  today,
}: About & { logs: DailyLog[]; profile: Profile }) {
  const { t } = useTranslation();
  const texts = useReportTexts();
  const unit = profile.preferredUnits.weight;
  const averages = weightReport(logs, unit, period, today).map((each) => each.average);
  const values = averages.filter(isNumber);

  return (
    <Card
      name={texts.names.weight}
      value={values.length > 0 ? texts.calculated(values[values.length - 1], unit) : null}
      toLog={t('progress.toLog.weight')}
      href={{ pathname: '/progress/[metric]', params: { metric: 'weight', period } }}
    >
      {values.length > 0 ? (
        <MiniChart
          series={[{ values: averages, look: 'line', curved: true }]}
          axis={fittedAxis(values)}
        />
      ) : null}
    </Card>
  );
}

function BarCards({ logs, period, today }: About & { logs: DailyLog[] }) {
  const { t } = useTranslation();
  const texts = useReportTexts();

  return barMetrics.map((metric) => {
    const value = periodAverage(logs, metric, period, today);
    const bars = barReport(logs, metric, period, today).map((bar) => bar.value);
    return (
      <Card
        key={metric}
        name={texts.names[metric]}
        value={value === null ? null : texts.amount(metric, value)}
        toLog={t(`progress.toLog.${metric}`)}
        href={{ pathname: '/progress/[metric]', params: { metric, period } }}
      >
        <MiniChart
          series={[{ values: bars, look: 'bars' }]}
          axis={zeroAxis(bars.filter(isNumber))}
        />
      </Card>
    );
  });
}

/** The first chosen measurement that has something to show in the period. */
function MeasurementsCard(props: About & { measured: MeasurementDay[]; profile: Profile }) {
  const { measured, profile, period, today } = props;
  const { t } = useTranslation();
  const texts = useReportTexts();
  const unit = profile.preferredUnits.length;
  const chosen = measurementTypes.filter((type) => profile.measurements?.includes(type));
  // The user measures nothing, so there is nothing to expect here.
  if (profile.measurements?.length === 0) return null;

  const type = chosen.find((each) => sizeReport(measured, each, period, today).length > 0);
  const lines = type ? sizeReport(measured, type, period, today) : [];
  const values = lines.map(({ sizes }) => sizes.map((size) => size && inUnit(size, unit)));
  const latest = lines[0]?.sizes.filter((size) => size !== null).at(-1);

  return (
    <Card
      name={t('measurements.name')}
      value={
        type && latest ? `${t(`measurements.types.${type}`)} ${texts.saved(latest, unit)}` : null
      }
      toLog={t('progress.toLog.measurements')}
      href={{ pathname: '/progress/[metric]', params: { metric: 'measurements', period } }}
    >
      {type ? (
        <MiniChart
          series={values.map((line, index) => ({
            values: line,
            look: index === 0 ? 'line' : 'dashedLine',
          }))}
          axis={fittedAxis(values.flat().filter(isNumber))}
        />
      ) : null}
    </Card>
  );
}

function PhotosCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { status, data: photos, reload } = usePhotos();
  const latest = photos?.at(-1);

  if (status === 'error') return <LoadError onRetry={() => void reload()} />;
  if (!photos) return null;
  return (
    <Card
      name={t('photos.name')}
      value={latest ? t('progress.photoCount', { count: photos.length }) : null}
      toLog={t('progress.toLog.photos')}
      href="/progress/photos"
    >
      {latest ? (
        <Image
          source={{ uri: photosRepo.uri(latest) }}
          style={[styles.photo, { backgroundColor: colors.border }]}
        />
      ) : null}
    </Card>
  );
}

function ConsistencyCard({ logs, today }: { logs: DailyLog[]; today: LocalDay }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const consistency = consistencyOf(logs, today);

  return (
    <Card
      name={t('progress.consistency')}
      value={
        consistency
          ? t('progress.complete', {
              count: consistency.complete.size,
              percentage: consistency.percentage,
            })
          : null
      }
      toLog={t('progress.toLog.consistency')}
      href="/progress/consistency"
    >
      <Ionicons name="calendar-outline" size={24} color={colors.accent} />
    </Card>
  );
}

type CardProps = {
  name: string;
  /** Null without data: then it says what to log. */
  value: string | null;
  toLog: string;
  href: Href;
  /** The small chart, or what stands for it. */
  children: ReactNode;
};

function Card({ name, value, toLog, href, children }: CardProps) {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityValue={{ text: value ?? toLog }}
      onPress={() => router.navigate(href)}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.texts}>
        <Text style={[styles.name, { color: colors.textMuted }]}>{name}</Text>
        <Text style={value ? [styles.value, { color: colors.text }] : { color: colors.textMuted }}>
          {value ?? toLog}
        </Text>
      </View>
      {value ? children : null}
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cards: { gap: spacing.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 76,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xs },
  name: { fontSize: fontSizes.small },
  value: { fontSize: fontSizes.body, fontWeight: '600' },
  photo: { width: 36, height: 48, borderRadius: spacing.xs },
});
