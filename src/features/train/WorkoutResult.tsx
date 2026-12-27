import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { formatTime } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { useProfile } from '@/shared/profile/useProfile';
import { formatWhole } from '@/shared/quantity/quantity';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { units } from '@/shared/types/quantity';
import type { Workout } from '@/shared/types/workout';
import { totalLoad } from '@/shared/workouts/totalLoad';

import { formatDuration } from '@/shared/dates/duration';
import { compareLoad, durationOf, totalTime } from './summary';
import { countSets } from './workout';

/** What a workout adds up to: its load or its time, how long it took and its sets. */
export function WorkoutResult({ workout }: { workout: Workout }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { status, data: profile } = useProfile();
  // Nothing is shown in a unit that could be the wrong one.
  if (status === 'loading') return null;

  const load = totalLoad(workout, profile?.preferredUnits.weight ?? units.weight[0]);
  const time = totalTime(workout);
  const minutes = durationOf(workout);
  const compared = compareLoad(load);
  const { startedAt, finishedAt } = workout;

  return (
    <View style={styles.results}>
      {load.value > 0 ? (
        <Result
          label={t('result.load')}
          value={`${formatWhole(load.value, language)} ${load.unit}`}
          note={
            compared
              ? t('result.lifted', {
                  thing: t(`result.things.${compared.reference}`, { count: compared.count }),
                })
              : undefined
          }
        />
      ) : time > 0 ? (
        <Result label={t('result.time')} value={formatDuration(time)} />
      ) : null}
      <View style={styles.pair}>
        {minutes !== null && startedAt && finishedAt ? (
          <Result
            label={t('result.duration')}
            value={t('result.minutes', { count: minutes })}
            note={t('result.fromTo', {
              from: formatTime(new Date(startedAt), language),
              to: formatTime(new Date(finishedAt), language),
            })}
          />
        ) : null}
        <Result label={t('result.sets')} value={String(countSets(workout))} />
      </View>
    </View>
  );
}

function Result({ label, value, note }: { label: string; value: string; note?: string }) {
  const { colors } = useTheme();

  return (
    <View accessible style={[styles.result, { backgroundColor: colors.surface }]}>
      <Text style={[styles.small, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
      {note ? <Text style={[styles.small, { color: colors.textMuted }]}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  results: { gap: spacing.md },
  pair: { flexDirection: 'row', gap: spacing.md },
  result: {
    flexGrow: 1,
    flexShrink: 1,
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  small: { fontSize: fontSizes.small },
  value: { fontSize: fontSizes.heading, fontWeight: '700' },
});
