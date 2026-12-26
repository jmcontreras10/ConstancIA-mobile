import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = {
  /** What was done in each one, read aloud. Drawn too, unless `render` does it. */
  texts: string[];
  /** The one being corrected. */
  editing: number | null;
  onOpen: (index: number) => void;
  render?: (index: number) => ReactNode;
};

/** The sets already saved. Tapping one corrects it. */
export function SavedSets({ texts, editing, onOpen, render }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  if (texts.length === 0) return null;
  return (
    <View style={[styles.sets, { backgroundColor: colors.surface }]}>
      {texts.map((text, index) => (
        <Pressable
          key={index}
          accessibilityRole="button"
          accessibilityLabel={t('workout.set', { number: index + 1 })}
          accessibilityValue={{ text }}
          accessibilityState={{ selected: editing === index }}
          onPress={() => onOpen(index)}
          style={({ pressed }) => [
            styles.set,
            index > 0 && [styles.divider, { borderColor: colors.border }],
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.number, { color: colors.textMuted }]}>{index + 1}</Text>
          <View style={styles.content}>
            {render?.(index) ?? <Text style={[styles.value, { color: colors.text }]}>{text}</Text>}
          </View>
          <Ionicons
            name={editing === index ? 'pencil' : 'checkmark'}
            size={20}
            color={editing === index ? colors.accent : colors.success}
          />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sets: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  set: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  number: { minWidth: 16, fontSize: fontSizes.body },
  content: { flex: 1, gap: spacing.xs },
  value: { fontSize: fontSizes.body, fontWeight: '600' },
});
