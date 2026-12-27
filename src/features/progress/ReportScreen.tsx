import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { ChipSelector } from '@/shared/components/ChipSelector';
import { LoadError } from '@/shared/components/LoadError';
import { PeriodSelector } from '@/shared/components/PeriodSelector';
import { Screen } from '@/shared/components/Screen';
import { daysOf, periods } from '@/shared/dates/period';
import { useToday } from '@/shared/dates/useToday';
import { useProfile } from '@/shared/profile/useProfile';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { type MeasurementType, measurementTypes } from '@/shared/types/measurement';
import type { Profile } from '@/shared/types/profile';
import { units } from '@/shared/types/quantity';

import { Chart } from './Chart';
import { Empty, Key, Legend, UnitSwitch } from './ReportParts';
import {
  type About,
  type BarMetric,
  barMetrics,
  barReport,
  chartGoal,
  fittedAxis,
  sizeReport,
  weightReport,
  zeroAxis,
} from './reports';
import { TotalsReport } from './TotalsReport';
import { useActiveGoals, useLogs, useMeasured } from './useProgress';
import { inUnit, useReportTexts } from './useReportTexts';

const metrics = ['weight', ...barMetrics, 'measurements', 'load', 'workouts'] as const;
const isNumber = (value: number | null | undefined) => typeof value === 'number';

/** One report in full. */
export function ReportScreen() {
  const params = useLocalSearchParams<{ metric: string; period?: string }>();
  const router = useRouter();
  const today = useToday();
  const texts = useReportTexts();
  const { data: profile } = useProfile();
  const [period, setPeriod] = useState(
    () => periods.find((each) => each === params.period) ?? 'month',
  );
  const metric = metrics.find((each) => each === params.metric);

  if (!metric) return <Redirect href="/progress" />;
  const about = { period, today };
  return (
    <Screen
      title={texts.names[metric]}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress'))}
    >
      <PeriodSelector selected={period} onSelect={setPeriod} />
      {!profile ? null : metric === 'weight' ? (
        <WeightReport profile={profile} {...about} />
      ) : metric === 'measurements' ? (
        <SizeReport profile={profile} {...about} />
      ) : metric === 'load' || metric === 'workouts' ? (
        <TotalsReport metric={metric} profile={profile} {...about} />
      ) : (
        <BarsReport metric={metric} {...about} />
      )}
    </Screen>
  );
}

function WeightReport({ profile, period, today }: About & { profile: Profile }) {
  const { t } = useTranslation();
  const texts = useReportTexts();
  const [unit, setUnit] = useState(profile.preferredUnits.weight);
  const logs = useLogs();
  const goals = useActiveGoals();

  if (logs.status === 'error' || goals.status === 'error')
    return <LoadError onRetry={() => void Promise.all([logs.reload(), goals.reload()])} />;
  if (!logs.data || goals.status !== 'ready') return null;

  const days = weightReport(logs.data, unit, period, today);
  const entries = days.map(({ entry }) => entry && inUnit(entry, unit));
  const averages = days.map(({ average }) => average);
  const goal = chartGoal(goals.data, 'weight', unit);
  const values = [...entries, ...averages].filter(isNumber);

  return (
    <>
      <UnitSwitch options={units.weight} selected={unit} onSelect={setUnit} />
      {values.length === 0 ? (
        <Empty toLog={t('progress.toLog.weight')} />
      ) : (
        <View style={styles.report}>
          <Chart
            key={period}
            label={texts.names.weight}
            slots={days}
            series={[
              { values: entries, look: 'dots' },
              { values: averages, look: 'line', curved: true },
            ]}
            axis={fittedAxis([...values, goal?.min].filter(isNumber))}
            goal={goal}
            tickText={texts.tick}
            describe={(index) => {
              const { entry, average } = days[index];
              return {
                value: texts.saved(entry!, unit),
                date: texts.date(days[index]),
                detail: t('progress.weekAverage', { value: texts.calculated(average!, unit) }),
              };
            }}
          />
          <Legend>
            <Key look="line" text={t('progress.curve')} />
            <Key look="dot" text={t('progress.entry')} />
            {goal?.min === undefined ? null : (
              <Key
                look="goal"
                text={t('progress.goal', { goal: texts.calculated(goal.min, unit) })}
              />
            )}
          </Legend>
        </View>
      )}
    </>
  );
}

function BarsReport({ metric, period, today }: About & { metric: BarMetric }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const texts = useReportTexts();
  const logs = useLogs();
  const goals = useActiveGoals();

  if (logs.status === 'error' || goals.status === 'error')
    return <LoadError onRetry={() => void Promise.all([logs.reload(), goals.reload()])} />;
  if (!logs.data || goals.status !== 'ready') return null;

  const bars = barReport(logs.data, metric, period, today);
  const values = bars.map(({ value }) => value);
  const present = values.filter(isNumber);
  // The unit does not matter: only the weight has one.
  const goal = chartGoal(goals.data, metric, 'kg');
  if (present.length === 0) return <Empty toLog={t(`progress.toLog.${metric}`)} />;
  const highest = [...present, goal?.min, goal?.max].filter(isNumber);
  const isBand = goal?.min !== undefined && goal.max !== undefined;

  return (
    <View style={styles.report}>
      <Chart
        key={period}
        label={texts.names[metric]}
        slots={bars}
        series={[{ values, look: 'bars' }]}
        axis={zeroAxis(highest, metric === 'sleepMinutes' ? 60 : 1)}
        goal={goal}
        tickText={(value) => texts.barTick(metric, value)}
        describe={(index) => ({
          value: texts.amount(metric, values[index]!),
          date: texts.date(bars[index]),
        })}
      />
      {goal ? (
        <Legend>
          <Key
            look={isBand ? 'band' : 'goal'}
            text={t('progress.goal', { goal: texts.barGoal(goal, metric) })}
          />
        </Legend>
      ) : null}
      {bars.length !== daysOf(period, today).length ? (
        <Text style={[styles.small, { color: colors.textMuted }]}>{t('progress.weekly')}</Text>
      ) : null}
    </View>
  );
}

function SizeReport({ profile, period, today }: About & { profile: Profile }) {
  const { t } = useTranslation();
  const texts = useReportTexts();
  const [unit, setUnit] = useState(profile.preferredUnits.length);
  const [picked, setPicked] = useState<MeasurementType | null>(null);
  const { status, data: measured, reload } = useMeasured();

  if (status === 'error') return <LoadError onRetry={() => void reload()} />;
  if (!measured) return null;

  const chosen = measurementTypes.filter((type) => profile.measurements?.includes(type));
  // It opens on one with something to show.
  const type =
    picked ??
    chosen.find((each) => sizeReport(measured, each, period, today).length > 0) ??
    chosen[0];
  if (!type) return <Empty toLog={t('progress.toLog.measurements')} />;

  const lines = sizeReport(measured, type, period, today);
  const values = lines.map(({ sizes }) => sizes.map((size) => size && inUnit(size, unit)));
  const slots = daysOf(period, today).map((day) => ({ from: day, to: day }));
  const name = t(`measurements.types.${type}`);

  return (
    <>
      <ChipSelector
        label={t('measurements.name')}
        options={chosen}
        selected={type}
        onSelect={setPicked}
        names={
          Object.fromEntries(
            measurementTypes.map((each) => [each, t(`measurements.types.${each}`)]),
          ) as Record<MeasurementType, string>
        }
      />
      <UnitSwitch options={units.length} selected={unit} onSelect={setUnit} />
      {lines.length === 0 ? (
        <Empty toLog={t('progress.toLog.measurements')} />
      ) : (
        <View style={styles.report}>
          <Chart
            key={`${type} ${period}`}
            label={name}
            slots={slots}
            series={lines.map(({ side }, index) => ({
              values: values[index],
              look: side === 'left' ? 'dashedLine' : 'line',
              marked: true,
            }))}
            axis={fittedAxis(values.flat().filter(isNumber))}
            tickText={texts.tick}
            describe={(index) => ({
              value: lines
                .flatMap(({ side, sizes }) => {
                  const size = sizes[index];
                  if (!size) return [];
                  const text = texts.saved(size, unit);
                  return [side ? `${t(`measurements.sides.${side}`)} ${text}` : text];
                })
                .join(' · '),
              date: texts.date(slots[index]),
            })}
          />
          <Legend>
            {lines.map(({ side }) =>
              side ? (
                <Key
                  key={side}
                  look={side === 'left' ? 'dashedLine' : 'line'}
                  text={t(`measurements.sides.${side}`)}
                />
              ) : null,
            )}
          </Legend>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  report: { gap: spacing.md },
  small: { fontSize: fontSizes.small },
});
