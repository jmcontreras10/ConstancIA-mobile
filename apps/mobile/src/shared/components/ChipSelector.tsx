import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props<T extends string> = {
  label: string;
  options: readonly T[];
  selected: T | null;
  onSelect: (option: T | null) => void;
  names: Record<T, string>;
  /** The first chip, which selects no option. Without it, one is always selected. */
  noneName?: string;
  /** Shows every chip in several lines, instead of one line that scrolls sideways. */
  wrap?: boolean;
};

/** More options than fit side by side, with one selected or none. */
export function ChipSelector<T extends string>(props: Props<T>) {
  const { label, options, selected, onSelect, names, noneName, wrap = false } = props;
  const { colors } = useTheme();

  const chips = [...(noneName ? [null] : []), ...options].map((option) => {
    const checked = option === selected;
    return (
      <Pressable
        key={option ?? ''}
        accessibilityRole="radio"
        accessibilityState={{ checked }}
        onPress={() => onSelect(option)}
        style={[
          styles.chip,
          checked
            ? { backgroundColor: colors.accent, borderColor: colors.accent }
            : { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.name, { color: checked ? colors.onAccent : colors.text }]}>
          {option ? names[option] : noneName}
        </Text>
      </Pressable>
    );
  });

  return wrap ? (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.lines}>
      {chips}
    </View>
  ) : (
    <ScrollView
      horizontal
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      style={styles.edgeToEdge}
      contentContainerStyle={styles.line}
    >
      {chips}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  lines: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  // The chips scroll up to the edge of the screen, past the margin of its content.
  edgeToEdge: { marginHorizontal: -spacing.lg },
  line: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radii.full,
  },
  name: { fontSize: fontSizes.small, fontWeight: '600' },
});
