import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = {
  label: string;
  /** Says in gray, next to the label, that it can be left empty. */
  optional?: boolean;
  error?: string;
  children: ReactNode;
};

/** A label, the control below it, and what is wrong with it if anything is. */
export function Field({ label, optional, error, children }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>
        {label}
        {optional ? (
          <Text style={[styles.optional, { color: colors.textMuted }]}>
            {` ${t('common.optionalMark')}`}
          </Text>
        ) : null}
      </Text>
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
  optional: { fontWeight: '400' },
  error: { fontSize: fontSizes.small },
});
