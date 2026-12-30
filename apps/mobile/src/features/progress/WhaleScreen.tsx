import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useToday } from '@/shared/dates/useToday';
import { useProfile } from '@/shared/profile/useProfile';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Profile } from '@/shared/types/profile';
import { units } from '@/shared/types/quantity';
import type { Workout } from '@/shared/types/workout';

import { ProgressBar } from './ProgressBar';
import { UnitSwitch } from './ReportParts';
import { whaleOfMonth } from './training';
import { useWorkouts } from './useProgress';
import { useReportTexts } from './useReportTexts';
import { useWhaleTexts } from './useWhaleTexts';

/** What was lifted this month, compared with a whale. */
export function WhaleScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: profile } = useProfile();
  const { status, data: workouts, reload } = useWorkouts();

  return (
    <Screen
      title={t('progress.whale')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress'))}
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {profile && workouts ? <Whale workouts={workouts} profile={profile} /> : null}
    </Screen>
  );
}

function Whale({ workouts, profile }: { workouts: Workout[]; profile: Profile }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const today = useToday();
  const texts = useReportTexts();
  const [unit, setUnit] = useState(profile.preferredUnits.weight);
  const whale = whaleOfMonth(workouts, unit, today);
  const { title, next } = useWhaleTexts()(whale);
  const small = [styles.small, { color: colors.textMuted }];

  return (
    <>
      <UnitSwitch options={units.weight} selected={unit} onSelect={setUnit} />
      <View accessible style={[styles.total, { backgroundColor: colors.surface }]}>
        <Text style={[styles.value, { color: colors.text }]}>{title}</Text>
        <ProgressBar done={whale.lifted.value / whale.goal.value} height={16} />
        {next ? <Text style={small}>{next}</Text> : null}
      </View>
      <Text style={small}>
        {t('progress.whaleNote', { goal: texts.load(whale.goal.value, unit) })}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  total: { gap: spacing.md, padding: spacing.md, borderRadius: radii.md },
  value: { fontSize: fontSizes.heading, fontWeight: '700' },
  small: { fontSize: fontSizes.small },
});
