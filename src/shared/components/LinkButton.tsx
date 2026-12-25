import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = {
  title: string;
  onPress: () => void;
  icon?: IconName;
  /** Puts the icon after the text, such as an arrow that goes forward. */
  iconAtEnd?: boolean;
  /** For something that deletes. */
  destructive?: boolean;
};

/** An action written as plain text, quieter than a button. */
export function LinkButton({ title, onPress, icon, iconAtEnd = false, destructive }: Props) {
  const { colors } = useTheme();
  const color = destructive ? colors.error : colors.accent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.link,
        iconAtEnd && styles.reversed,
        pressed && styles.pressed,
      ]}
    >
      {icon ? <Ionicons name={icon} size={22} color={color} /> : null}
      <Text numberOfLines={1} style={[styles.title, { color }]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    flexShrink: 1,
  },
  reversed: { flexDirection: 'row-reverse' },
  pressed: { opacity: 0.6 },
  title: { flexShrink: 1, fontSize: fontSizes.body, fontWeight: '600' },
});
