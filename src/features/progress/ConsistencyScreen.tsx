import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { firstOfMonth, formatLocalDay, fromLocalDay, type LocalDay } from '@/shared/dates/localDay';
import { useToday } from '@/shared/dates/useToday';
import { useLanguage } from '@/shared/i18n';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { type Consistency, consistencyOf, nextMonth, previousMonth, weeksOf } from './consistency';
import { Stepper } from './Stepper';
import { useLogs } from './useProgress';

export function ConsistencyScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const router = useRouter();
  const today = useToday();
  const { status, data: logs, reload } = useLogs();
  const consistency = logs && consistencyOf(logs, today);

  return (
    <Screen
      title={t('progress.consistency')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress'))}
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {consistency === null ? (
        <Text style={[styles.empty, { color: colors.textMuted }]}>
          {t('progress.toLog.consistency')}
        </Text>
      ) : null}
      {consistency ? (
        <>
          <View accessible style={[styles.total, { backgroundColor: colors.surface }]}>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {t('progress.completeTitle')}
            </Text>
            <Text style={[styles.value, { color: colors.text }]}>
              {t('progress.complete', {
                count: consistency.complete.size,
                percentage: consistency.percentage,
              })}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {t('progress.since', { date: formatLocalDay(consistency.firstDay, language) })}
            </Text>
          </View>
          <Calendar consistency={consistency} today={today} />
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {t('progress.completeNote')}
          </Text>
        </>
      ) : null}
    </Screen>
  );
}

/** One month, with the complete days marked. It goes back to the month of the first entry. */
function Calendar({ consistency, today }: { consistency: Consistency; today: LocalDay }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const { complete, firstDay } = consistency;
  const [month, setMonth] = useState(() => firstOfMonth(today));
  const weeks = weeksOf(month, language === 'es');
  const weekdays = weeks[1].map((day) =>
    fromLocalDay(day!).toLocaleDateString(language, { weekday: 'narrow' }),
  );

  return (
    <View style={styles.calendar}>
      <Stepper
        text={fromLocalDay(month).toLocaleDateString(language, { month: 'long', year: 'numeric' })}
        previousLabel={t('progress.previousMonth')}
        nextLabel={t('progress.nextMonth')}
        onPrevious={
          month > firstOfMonth(firstDay) ? () => setMonth(previousMonth(month)) : undefined
        }
        onNext={month < firstOfMonth(today) ? () => setMonth(nextMonth(month)) : undefined}
      />
      <View style={styles.week}>
        {weekdays.map((name, index) => (
          <Text key={index} style={[styles.weekday, { color: colors.textMuted }]}>
            {name}
          </Text>
        ))}
      </View>
      {weeks.map((week, row) => (
        <View key={row} style={styles.week}>
          {week.map((day, column) => {
            if (!day) return <View key={column} style={styles.cell} />;
            const done = complete.has(day);
            const outside = day < firstDay || day > today;
            const status = t(done ? 'progress.dayComplete' : 'progress.dayIncomplete');
            return (
              <View
                key={column}
                accessible
                accessibilityLabel={[
                  formatLocalDay(day, language),
                  ...(outside ? [] : [status]),
                ].join(', ')}
                style={styles.cell}
              >
                <View
                  style={[
                    styles.day,
                    done && { backgroundColor: colors.success },
                    day === today && !done && [styles.today, { borderColor: colors.accent }],
                  ]}
                >
                  <Text
                    style={[
                      styles.number,
                      done && styles.done,
                      {
                        color: done ? colors.background : outside ? colors.faint : colors.text,
                      },
                    ]}
                  >
                    {fromLocalDay(day).getDate()}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: fontSizes.body },
  small: { fontSize: fontSizes.small },
  total: { padding: spacing.md, gap: spacing.xs, borderRadius: radii.md },
  value: { fontSize: fontSizes.heading, fontWeight: '600' },
  calendar: { gap: spacing.sm },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: fontSizes.small },
  cell: { flex: 1, alignItems: 'center' },
  day: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
  },
  today: { borderWidth: 1 },
  number: { fontSize: fontSizes.body },
  done: { fontWeight: '700' },
});
