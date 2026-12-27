import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { formatLocalDay } from '@/shared/dates/localDay';
import { useExercises } from '@/shared/exercises/useExercises';
import { useLanguage } from '@/shared/i18n';
import { useProfile } from '@/shared/profile/useProfile';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Profile } from '@/shared/types/profile';
import { units } from '@/shared/types/quantity';

import { UnitSwitch } from './ReportParts';
import { doneExercises, type DoneRecord, recordsOf } from './training';
import { useWorkouts } from './useProgress';
import { useReportTexts } from './useReportTexts';

/** The best of every exercise, whatever the period. */
export function RecordsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const { data: profile } = useProfile();
  const workouts = useWorkouts();
  const list = useExercises();
  const failed = workouts.status === 'error' || list.status === 'error';
  const records = workouts.data && recordsOf(doneExercises(workouts.data));

  return (
    <Screen
      title={t('progress.records')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress'))}
    >
      {failed ? (
        <LoadError onRetry={() => void Promise.all([workouts.reload(), list.reload()])} />
      ) : null}
      {records?.length === 0 ? (
        <Text style={[styles.text, { color: colors.textMuted }]}>
          {t('progress.toLog.records')}
        </Text>
      ) : null}
      {records?.length && profile && list.status === 'ready' ? (
        <Records records={records} names={list.exercises} profile={profile} />
      ) : null}
    </Screen>
  );
}

type Props = { records: DoneRecord[]; names: { id: string; name: string }[]; profile: Profile };

function Records({ records, names, profile }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const language = useLanguage();
  const texts = useReportTexts();
  const [unit, setUnit] = useState(profile.preferredUnits.weight);

  return (
    <>
      <UnitSwitch options={units.weight} selected={unit} onSelect={setUnit} />
      <View style={[styles.list, { backgroundColor: colors.surface }]}>
        {records.map(({ exerciseId, record }, index) => {
          const name = names.find(({ id }) => id === exerciseId)?.name ?? '';
          const best = texts.bestSet(record, unit);
          const date = formatLocalDay(record.date, language);
          return (
            <Pressable
              key={exerciseId}
              accessibilityRole="button"
              accessibilityLabel={name}
              accessibilityValue={{ text: `${best}, ${date}` }}
              onPress={() =>
                router.navigate({
                  pathname: '/progress/exercise',
                  params: { exercise: exerciseId, period: 'year' },
                })
              }
              style={({ pressed }) => [
                styles.row,
                index > 0 && [styles.divider, { borderColor: colors.border }],
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.texts}>
                <Text style={[styles.text, { color: colors.text }]}>{name}</Text>
                <Text style={[styles.best, { color: colors.text }]}>{best}</Text>
                <Text style={[styles.small, { color: colors.textMuted }]}>{date}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.small, { color: colors.textMuted }]}>{t('progress.recordsNote')}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  best: { fontSize: fontSizes.heading, fontWeight: '700' },
  small: { fontSize: fontSizes.small },
  list: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xs },
});
