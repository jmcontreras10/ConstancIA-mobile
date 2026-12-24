import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props<T extends string> = {
  label: string;
  options: readonly T[];
  selected: T;
  onSelect: (option: T) => void;
  /** The text of each option. By default, the option itself. */
  names?: Record<T, string>;
};

/** A few options side by side, with one selected. */
export function OptionSelector<T extends string>(props: Props<T>) {
  const { label, options, selected, onSelect, names } = props;
  const { colors } = useTheme();

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.options, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      {options.map((option) => {
        const checked = option === selected;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked }}
            onPress={() => onSelect(option)}
            style={[styles.option, checked && { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.name, { color: checked ? colors.onAccent : colors.text }]}>
              {names?.[option] ?? option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  options: {
    flexDirection: 'row',
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.xs,
  },
  option: {
    flexGrow: 1,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md - spacing.xs,
  },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
});
