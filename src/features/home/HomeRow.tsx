import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = {
  name: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  /** What is written on the right. */
  status: string;
  /** Whether the status is something saved, and not a hint. */
  saved: boolean;
  logged: boolean;
  /** What is missing, below the name. */
  missing?: string | null;
  /** The status as it is read aloud. */
  spoken: string;
  first: boolean;
  onPress: () => void;
};

/** A row of a checklist: gray until it is logged, then green with a check. */
export function HomeRow(props: Props) {
  const { name, icon, status, saved, logged, missing, spoken, first, onPress } = props;
  const { colors } = useTheme();
  const color = logged ? colors.success : colors.textMuted;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityValue={{ text: spoken }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !first && [styles.divider, { borderColor: colors.border }],
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={icon} size={22} color={logged ? colors.text : colors.textMuted} />
      <View style={styles.texts}>
        <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
        {missing ? (
          <Text style={[styles.small, { color: colors.textMuted }]}>{missing}</Text>
        ) : null}
      </View>
      <Text style={[styles.status, saved ? styles.value : styles.small, { color }]}>{status}</Text>
      <Ionicons name={logged ? 'checkmark' : 'chevron-forward'} size={20} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  texts: { flexGrow: 1, flexShrink: 0, marginLeft: spacing.xs },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  small: { fontSize: fontSizes.small },
  status: { flexShrink: 1, textAlign: 'right' },
  value: { fontSize: fontSizes.body, fontWeight: '600' },
});
