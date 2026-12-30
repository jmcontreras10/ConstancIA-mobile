import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = { title: string; children: ReactNode };

/** The inside of a panel that comes up from the bottom. The panel itself is set in app/_layout. */
export function Drawer({ title, children }: Props) {
  const { colors } = useTheme();

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {title}
      </Text>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingTop: spacing.xl, gap: spacing.md },
  title: { fontSize: fontSizes.heading, fontWeight: '700' },
});
