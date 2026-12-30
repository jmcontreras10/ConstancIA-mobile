import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Profile } from '@/shared/types/profile';
import { units } from '@/shared/types/quantity';

import { Chart } from './Chart';
import { Empty, UnitSwitch } from './ReportParts';
import { type About, zeroAxis } from './reports';
import { type Total, totalOf, totalsReport, weeklyAverage } from './training';
import { useWorkouts } from './useProgress';
import { useReportTexts } from './useReportTexts';

/** The load or the workouts of each week. */
export function TotalsReport(props: About & { metric: Total; profile: Profile }) {
  const { metric, profile, period, today } = props;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const texts = useReportTexts();
  const [unit, setUnit] = useState(profile.preferredUnits.weight);
  const { status, data: workouts, reload } = useWorkouts();

  if (status === 'error') return <LoadError onRetry={() => void reload()} />;
  if (!workouts) return null;

  const bars = totalsReport(workouts, totalOf(metric, unit), period, today);
  const values = bars.map(({ value }) => value);
  const average = weeklyAverage(bars, period);

  return (
    <>
      {metric === 'load' ? (
        <UnitSwitch options={units.weight} selected={unit} onSelect={setUnit} />
      ) : null}
      {average === null ? (
        <Empty toLog={t(`progress.toLog.${metric}`)} />
      ) : (
        <View style={styles.report}>
          <Chart
            key={period}
            label={texts.names[metric]}
            slots={bars}
            series={[{ values, look: 'bars' }]}
            axis={zeroAxis(values.filter((value) => value !== null))}
            tickText={texts.whole}
            describe={(index) => ({
              value:
                metric === 'load'
                  ? texts.load(values[index]!, unit)
                  : t('progress.workoutCount', { count: values[index]! }),
              date: texts.days(bars[index]),
            })}
          />
          {period === 'week' ? null : (
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {[
                t('progress.average', { value: texts.total(metric, average, unit) }),
                t('progress.eachWeek'),
              ].join('\n')}
            </Text>
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  report: { gap: spacing.md },
  small: { fontSize: fontSizes.small, lineHeight: 20 },
});
