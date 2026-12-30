import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type CardProps = {
  name: string;
  /** Null without data: then it says what to log. */
  value: string | null;
  toLog?: string;
  /** What a screen reader also says, when `below` has a text. */
  detail?: string;
  href: Href;
  /** The small chart, or what stands for it. */
  children?: ReactNode;
  /** Something as wide as the card, under its value. */
  below?: ReactNode;
};

/** A report in Progress: its name, its value and what opens it in full. */
export function Card({ name, value, toLog, detail, href, children, below }: CardProps) {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityValue={{ text: [value ?? toLog, detail].filter(Boolean).join(', ') }}
      onPress={() => router.navigate(href)}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.texts}>
        <Text style={[styles.name, { color: colors.textMuted }]}>{name}</Text>
        <Text style={value ? [styles.value, { color: colors.text }] : { color: colors.textMuted }}>
          {value ?? toLog}
        </Text>
        {below}
      </View>
      {value ? children : null}
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 76,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xs },
  name: { fontSize: fontSizes.small },
  value: { fontSize: fontSizes.body, fontWeight: '600' },
});
