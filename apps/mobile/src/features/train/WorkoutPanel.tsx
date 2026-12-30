import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/shared/components/Button';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Workout } from '@/shared/types/workout';

import { DoneExercises } from './DoneExercises';
import { supersetOf, ungroupDone } from './superset';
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
  const { open, openSuperset } = useWorkoutViewFromPanel();

  if (!workout) return null;
  const done = workout.exercises;

  async function remove(id: string) {
    const saved = await save(() => workoutsRepo.change((latest) => removeExercise(latest, id)));
    if (saved && done.length === 1) onClose();
  }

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

        <DoneExercises
          exercises={done}
          describe={({ sets }) => texts.sets(sets.length)}
          onOpen={(id) => {
            const together = supersetOf(workout, id);
            if (together.length > 0) openSuperset(together);
            else open(id);
            onClose();
          }}
          onRemove={(id) => void remove(id)}
          onGroup={() => {
            onClose();
            router.navigate('/workout/group');
          }}
          onUngroup={(id) =>
            void save(() => workoutsRepo.change((latest) => ungroupDone(latest, id)))
          }
        />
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
  footer: { padding: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
});
