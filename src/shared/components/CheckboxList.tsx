import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props<T extends string> = {
  items: { id: T; name: string; details: string }[];
  chosen: T[];
  onChange: (chosen: T[]) => void;
};

/** A list to choose several things from. */
export function CheckboxList<T extends string>({ items, chosen, onChange }: Props<T>) {
  const { colors } = useTheme();

  const toggle = (id: T) =>
    onChange(chosen.includes(id) ? chosen.filter((each) => each !== id) : [...chosen, id]);

  return (
    <View style={[styles.list, { backgroundColor: colors.surface }]}>
      {items.map(({ id, name, details }, index) => {
        const checked = chosen.includes(id);
        return (
          <Pressable
            key={id}
            accessibilityRole="checkbox"
            accessibilityLabel={name}
            accessibilityValue={{ text: details }}
            accessibilityState={{ checked }}
            onPress={() => toggle(id)}
            style={({ pressed }) => [
              styles.row,
              index > 0 && [styles.divider, { borderColor: colors.border }],
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={checked ? 'checkbox' : 'square-outline'}
              size={24}
              color={checked ? colors.accent : colors.textMuted}
            />
            <View style={styles.texts}>
              <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>{details}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  small: { fontSize: fontSizes.small },
  list: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xs },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
});
