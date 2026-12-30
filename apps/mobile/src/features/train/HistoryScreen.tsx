import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useExercises } from '@/shared/exercises/useExercises';
import { useLiveData } from '@/shared/repositories/useLiveData';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { useSessions } from './useSessions';
import { useWorkoutTexts } from './useWorkoutTexts';
import { titleOf } from './workout';

/** Every finished workout, from the newest to the oldest. */
export function HistoryScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  // Progress opens this same list.
  const tab = useLocalSearchParams<{ from?: string }>().from === 'progress' ? 'progress' : 'train';
  const texts = useWorkoutTexts();
  const list = useExercises();
  const sessions = useSessions();
  const { status, data: workouts, reload } = useLiveData(workoutsRepo.table, workoutsRepo.finished);

  return (
    <Screen
      title={t('history.title')}
      backTitle={t(`tabs.${tab}`)}
      onBack={() => (router.canGoBack() ? router.back() : router.replace(`/${tab}`))}
    >
      {[status, list.status, sessions.status].includes('error') ? (
        <LoadError onRetry={() => void Promise.all([reload(), list.reload(), sessions.reload()])} />
      ) : null}
      {workouts?.length === 0 ? (
        <Text style={[styles.text, { color: colors.textMuted }]}>{t('history.empty')}</Text>
      ) : null}
      {workouts?.length && list.status === 'ready' && sessions.status === 'ready' ? (
        <View style={[styles.list, { backgroundColor: colors.surface }]}>
          {workouts.map((workout, index) => {
            const title = titleOf(workout, list.exercises);
            const about = texts.about(workout, sessions.sessionOf(workout));
            return (
              <Pressable
                key={workout._id}
                accessibilityRole="button"
                accessibilityLabel={title}
                accessibilityValue={{ text: about }}
                onPress={() =>
                  router.navigate({ pathname: '/history/[id]', params: { id: workout._id } })
                }
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && [styles.divider, { borderColor: colors.border }],
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.texts}>
                  <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                    {title}
                  </Text>
                  <Text style={[styles.small, { color: colors.textMuted }]}>{about}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  list: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xs },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  small: { fontSize: fontSizes.small },
});
