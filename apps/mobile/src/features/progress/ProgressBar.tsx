import { StyleSheet, View } from 'react-native';

import { radii } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

/** How much of something is done, from 0 to 1. The numbers are next to it. */
export function ProgressBar({ done, height = 8 }: { done: number; height?: number }) {
  const { colors } = useTheme();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.track, { height, backgroundColor: colors.border }]}
    >
      <View style={{ width: `${done * 100}%`, height, backgroundColor: colors.accent }} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: radii.full, overflow: 'hidden' },
});
