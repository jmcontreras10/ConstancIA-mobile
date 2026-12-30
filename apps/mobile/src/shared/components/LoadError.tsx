import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { Button } from './Button';

/** Says that the saved data could not be read, and offers to try again. */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.error}>
      <Text style={[styles.message, { color: colors.text }]}>{t('errors.load')}</Text>
      <Button title={t('errors.retry')} onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  error: { gap: spacing.md },
  message: { fontSize: fontSizes.body, textAlign: 'center' },
});
