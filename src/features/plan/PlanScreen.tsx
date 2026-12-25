import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/shared/components/Button';
import { Screen } from '@/shared/components/Screen';
import { fontSizes } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

export function PlanScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Screen title={t('tabs.plan')}>
      <Text style={[styles.message, { color: colors.textMuted }]}>{t('plan.empty')}</Text>
      <Button
        title={t('exercises.title')}
        secondary
        onPress={() => router.navigate('/exercises')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: { fontSize: fontSizes.body },
});
