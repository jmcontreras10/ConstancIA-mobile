import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = { label: string; error?: string; children: ReactNode };

/** A label, the control below it, and what is wrong with it if anything is. */
export function Field({ label, error, children }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      {children}
      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: colors.error }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  label: { fontSize: fontSizes.body, fontWeight: '600' },
  error: { fontSize: fontSizes.small },
});
