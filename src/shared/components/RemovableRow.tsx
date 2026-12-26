import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = {
  name: string;
  details?: string;
  /** What the user wrote about it. */
  comment?: string;
  /** Draws a line above, for the rows after the first one of a group. */
  divider?: boolean;
  onOpen: () => void;
  removeLabel: string;
  onRemove: () => void;
};

/** Something in a list, which opens when tapped and has a trash button. */
export function RemovableRow(props: Props) {
  const { name, details, comment, divider = false, onOpen, removeLabel, onRemove } = props;
  const { colors } = useTheme();

  return (
    <View style={[styles.row, divider && [styles.divider, { borderColor: colors.border }]]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityValue={{ text: [details, comment].filter(Boolean).join('. ') }}
        onPress={onOpen}
        style={({ pressed }) => [styles.content, pressed && styles.pressed]}
      >
        <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
        {details ? (
          <Text style={[styles.small, { color: colors.textMuted }]}>{details}</Text>
        ) : null}
        {comment ? (
          <Text style={[styles.small, styles.comment, { color: colors.textMuted }]}>{comment}</Text>
        ) : null}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={removeLabel}
        onPress={onRemove}
        style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
      >
        <Ionicons name="trash-outline" size={22} color={colors.error} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  content: {
    flex: 1,
    minHeight: 64,
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  pressed: { opacity: 0.6 },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  small: { fontSize: fontSizes.small },
  comment: { fontStyle: 'italic' },
  // Large enough to never open the row by mistake.
  remove: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
