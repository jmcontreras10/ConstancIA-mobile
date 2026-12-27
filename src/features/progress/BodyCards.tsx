import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import type { LocalDay } from '@/shared/dates/localDay';
import { photosRepo } from '@/shared/repositories/photosRepo';
import { spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { DailyLog } from '@/shared/types/dailyLog';
import { type MeasurementDay, measurementTypes } from '@/shared/types/measurement';
import type { Profile } from '@/shared/types/profile';

import { Card } from './Card';
import { MiniChart } from './Chart';
import { consistencyOf } from './consistency';
import {
  type About,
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

/** The reports of what is logged in Home. */
export function BodyCards({ profile, period, today }: About & { profile: Profile }) {
  const logs = useLogs();
  const measured = useMeasured();
  const about = { period, today };

  if (logs.status === 'error' || measured.status === 'error')
    return <LoadError onRetry={() => void Promise.all([logs.reload(), measured.reload()])} />;
  if (!logs.data || !measured.data) return null;
  return (
    <>
      <WeightCard logs={logs.data} profile={profile} {...about} />
      <BarCards logs={logs.data} {...about} />
      <MeasurementsCard measured={measured.data} profile={profile} {...about} />
      <PhotosCard />
      <ConsistencyCard logs={logs.data} today={today} />
    </>
  );
}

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

const styles = StyleSheet.create({
  photo: { width: 36, height: 48, borderRadius: spacing.xs },
});
