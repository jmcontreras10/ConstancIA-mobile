import { Pressable, StyleSheet, Text } from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = {
  title: string;
  onPress: () => void;
  /** Outlined, for an action next to the main one. */
  secondary?: boolean;
};

export function Button({ title, onPress, secondary = false }: Props) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary
          ? [styles.secondary, { borderColor: colors.border }]
          : { backgroundColor: colors.accent },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.title, { color: secondary ? colors.accent : colors.onAccent }]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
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
