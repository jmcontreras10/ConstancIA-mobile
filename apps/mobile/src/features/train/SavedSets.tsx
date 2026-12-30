import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = {
  /** What was done in each one, read aloud. Drawn too, unless `render` does it. */
  texts: string[];
  /** The one being corrected. */
  editing: number | null;
  onOpen: (index: number) => void;
  /** Called once the user confirms. */
  onDelete: (index: number) => void;
  /** What to know before deleting one. Without it, the set itself is shown. */
  deleteMessage?: string;
  render?: (index: number) => ReactNode;
};

/** The sets already saved. Tapping one corrects it, and its trash button deletes it. */
export function SavedSets(props: Props) {
  const { texts, editing, onOpen, onDelete, deleteMessage, render } = props;
  const { t } = useTranslation();
  const { colors } = useTheme();

  const askToDelete = (index: number) =>
    Alert.alert(t('workout.deleteTitle', { number: index + 1 }), deleteMessage ?? texts[index], [
      { text: t('train.cancel'), style: 'cancel' },
      { text: t('workout.deleteSet'), style: 'destructive', onPress: () => onDelete(index) },
    ]);

  if (texts.length === 0) return null;
  return (
    <View style={[styles.sets, { backgroundColor: colors.surface }]}>
      {texts.map((text, index) => (
        <View
          key={index}
          style={[styles.row, index > 0 && [styles.divider, { borderColor: colors.border }]]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('workout.set', { number: index + 1 })}
            accessibilityValue={{ text }}
            accessibilityState={{ selected: editing === index }}
            onPress={() => onOpen(index)}
            style={({ pressed }) => [styles.set, pressed && styles.pressed]}
          >
            <Text style={[styles.number, { color: colors.textMuted }]}>{index + 1}</Text>
            <View style={styles.content}>
              {render?.(index) ?? (
                <Text style={[styles.value, { color: colors.text }]}>{text}</Text>
              )}
            </View>
            <Ionicons
              name={editing === index ? 'pencil' : 'checkmark'}
              size={20}
              color={editing === index ? colors.accent : colors.success}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('workout.deleteNumber', { number: index + 1 })}
            onPress={() => askToDelete(index)}
            style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
          >
            <Ionicons name="trash-outline" size={22} color={colors.error} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sets: { borderRadius: radii.md, paddingLeft: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  set: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  // Large enough to never open the set by mistake.
  delete: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  number: { minWidth: 16, fontSize: fontSizes.body },
  content: { flex: 1, gap: spacing.xs },
  value: { fontSize: fontSizes.body, fontWeight: '600' },
});
