import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Drawer } from '@/shared/components/Drawer';
import { LoadError } from '@/shared/components/LoadError';
import { useExercises } from '@/shared/exercises/useExercises';
import { useLiveData } from '@/shared/repositories/useLiveData';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { useWorkoutTexts } from './useWorkoutTexts';

/** What was done of an exercise in every finished workout, from the newest to the oldest. */
export function ExerciseHistoryDrawer() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const texts = useWorkoutTexts();
  const { exercise } = useLocalSearchParams<{ exercise: string }>();
  const { exercises } = useExercises();
  const read = useCallback(() => workoutsRepo.historyOf(exercise), [exercise]);
  const { status, data: past, reload } = useLiveData(workoutsRepo.table, read);
  const name = exercises.find(({ id }) => id === exercise)?.name ?? '';

  return (
    <Drawer title={t('history.exerciseTitle', { name })}>
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {past?.length === 0 ? (
        <Text style={[styles.text, { color: colors.textMuted }]}>{t('history.exerciseEmpty')}</Text>
      ) : null}
      {past?.map(({ workoutId, date, done }) => (
        <View key={workoutId} accessible style={styles.past}>
          <Text style={[styles.small, { color: colors.textMuted }]}>{texts.day(date)}</Text>
          <Text style={[styles.text, { color: colors.text }]}>{texts.allSets(done)}</Text>
        </View>
      ))}
    </Drawer>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  small: { fontSize: fontSizes.small },
  past: { gap: spacing.xs },
});
