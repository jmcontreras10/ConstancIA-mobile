import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/shared/components/Button';
import { useExercises } from '@/shared/exercises/useExercises';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { fontSizes, spacing } from '@/shared/theme/theme';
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
            return (
              <View key={exerciseId} style={styles.row}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  accessibilityValue={{ text: texts.sets(sets.length) }}
                  onPress={() => {
                    open(exerciseId);
                    onClose();
                  }}
                  style={({ pressed }) => [styles.exercise, pressed && styles.pressed]}
                >
                  <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
                  <Text style={[styles.small, { color: colors.textMuted }]}>
                    {texts.sets(sets.length)}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('workout.removeNamed', { name })}
                  onPress={() => askToRemove(exerciseId, name)}
                  style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
                >
                  <Ionicons name="trash-outline" size={22} color={colors.error} />
                </Pressable>
              </View>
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
  row: { flexDirection: 'row', alignItems: 'center' },
  exercise: { flex: 1, minHeight: 64, justifyContent: 'center', gap: spacing.xs },
  pressed: { opacity: 0.6 },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  // Large enough to never open the exercise by mistake.
  remove: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
});
