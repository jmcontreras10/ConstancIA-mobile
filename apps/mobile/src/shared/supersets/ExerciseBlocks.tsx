import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { toBlocks } from './supersets';
import { useSupersetName } from './useSupersetName';

type Props<T> = {
  items: T[];
  idOf: (item: T) => string | undefined;
  /** Draws an exercise, with its key. The divider goes above it. */
  render: (item: T, divider: boolean) => ReactNode;
  /** What can be done with a whole superset, next to its name. */
  action?: (supersetId: string) => ReactNode;
  /** The space between exercises that are cards. The ones in a list are separated by lines. */
  gap?: number;
  dividers?: boolean;
};

/** A list of exercises, with the ones of each superset together under its name. */
export function ExerciseBlocks<T>(props: Props<T>) {
  const { items, idOf, render, action, gap, dividers = true } = props;
  const { colors } = useTheme();
  const nameOf = useSupersetName();

  return toBlocks(items, idOf).map((block, index) => {
    const divider = dividers && index > 0;
    const { supersetId } = block;
    if (!supersetId) return block.items.map((item) => render(item, divider));
    return (
      <View key={supersetId} style={divider && [styles.divider, { borderColor: colors.border }]}>
        <View style={styles.header}>
          <Ionicons name="link" size={18} color={colors.accent} />
          <Text style={[styles.name, { color: colors.accent }]}>{nameOf(block.items.length)}</Text>
          {action?.(supersetId)}
        </View>
        <View style={[styles.items, { borderColor: colors.accent, gap }]}>
          {block.items.map((item, position) => render(item, dividers && position > 0))}
        </View>
      </View>
    );
  });
}

const styles = StyleSheet.create({
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  name: { flex: 1, fontSize: fontSizes.small, fontWeight: '700' },
  items: { marginBottom: spacing.sm, paddingLeft: spacing.md, borderLeftWidth: 3 },
});
