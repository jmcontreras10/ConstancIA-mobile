import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = {
  title: string;
  onPress: () => void;
  /** Outlined, for an action next to the main one. */
  secondary?: boolean;
  icon?: ComponentProps<typeof Ionicons>['name'];
};

export function Button({ title, onPress, secondary = false, icon }: Props) {
  const { colors } = useTheme();
  const color = secondary ? colors.accent : colors.onAccent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary
          ? [styles.secondary, { borderColor: colors.border }]
          : { backgroundColor: colors.accent },
        pressed && styles.pressed,
      ]}
    >
      {icon ? <Ionicons name={icon} size={22} color={color} /> : null}
      <Text style={[styles.title, { color }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
  },
  secondary: { borderWidth: 1 },
  pressed: { opacity: 0.8 },
  title: { fontSize: fontSizes.body, fontWeight: '700' },
});
