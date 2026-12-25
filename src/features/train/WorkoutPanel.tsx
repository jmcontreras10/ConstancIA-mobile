import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/shared/components/Button';
import { useExercises } from '@/shared/exercises/useExercises';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Workout } from '@/shared/types/workout';

import { useWorkoutTexts } from './useWorkoutTexts';
import { useWorkoutViewFromPanel } from './useWorkoutView';
import { countSets, removeExercise } from './workout';

type Props = { workout: Workout | null; onClose: () => void };

/** What was done so far, to go back to any exercise, remove one or finish. It opens from the picker. */
export function WorkoutPanel({ workout, onClose }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const save = useSave();
  const texts = useWorkoutTexts();
  const { exercises } = useExercises();
  const { open } = useWorkoutViewFromPanel();

  if (!workout) return null;
  const done = workout.exercises;

  async function remove(id: string) {
    const saved = await save(() => workoutsRepo.change((latest) => removeExercise(latest, id)));
    if (saved && done.length === 1) onClose();
  }

  const askToRemove = (id: string, name: string) =>
    Alert.alert(t('workout.removeTitle', { name }), t('workout.removeMessage'), [
      { text: t('train.cancel'), style: 'cancel' },
      { text: t('workout.remove'), style: 'destructive', onPress: () => void remove(id) },
    ]);

  return (
    <SafeAreaView edges={['top', 'right', 'bottom']} style={styles.panel}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.texts}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
              {t('workout.listTitle')}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {`${texts.day(workout.date)} · ${texts.sets(countSets(workout))}`}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('workout.close')}
            hitSlop={spacing.md}
            onPress={onClose}
          >
            <Ionicons name="close" size={26} color={colors.accent} />
          </Pressable>
        </View>

        <View>
          {done.map(({ exerciseId, sets }) => {
            const name = exercises.find(({ id }) => id === exerciseId)?.name ?? '';
            const onRemove = () => askToRemove(exerciseId, name);
            return (
              <ReanimatedSwipeable
                key={exerciseId}
                friction={2}
                overshootRight={false}
                renderRightActions={() => (
                  // Screen readers remove it with the action of the row, without swiping.
                  <Pressable
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    onPress={onRemove}
                    style={styles.remove}
                  >
                    <Text style={[styles.name, { color: colors.error }]}>
                      {t('workout.remove')}
                    </Text>
                  </Pressable>
                )}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  accessibilityValue={{ text: texts.sets(sets.length) }}
                  accessibilityActions={[{ name: 'remove', label: t('workout.remove') }]}
                  onAccessibilityAction={onRemove}
                  onPress={() => {
                    open(exerciseId);
                    onClose();
                  }}
                  // Never see-through: the button to remove it is behind.
                  style={({ pressed }) => [
                    styles.row,
                    { backgroundColor: pressed ? colors.surface : colors.background },
                  ]}
                >
                  <View style={styles.texts}>
                    <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
                    <Text style={[styles.small, { color: colors.textMuted }]}>
                      {texts.sets(sets.length)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                </Pressable>
              </ReanimatedSwipeable>
            );
          })}
        </View>
      </ScrollView>
      <View style={[styles.footer, { borderColor: colors.border }]}>
        <Button
          title={t('workout.finish')}
          onPress={() => {
            onClose();
            router.navigate('/workout/finish');
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  texts: { flex: 1, gap: spacing.xs },
  title: { fontSize: fontSizes.heading, fontWeight: '700' },
  small: { fontSize: fontSizes.small },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 64,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
  },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  remove: { justifyContent: 'center', paddingHorizontal: spacing.md },
  footer: { padding: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
});
