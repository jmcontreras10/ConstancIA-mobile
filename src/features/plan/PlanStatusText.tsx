import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';

import { fontSizes } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { PlanStatus } from '@/shared/types/plan';

/** The status of a plan. Only the active one stands out. */
export function PlanStatusText({ status }: { status: PlanStatus }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Text
      style={[styles.status, { color: status === 'active' ? colors.accent : colors.textMuted }]}
    >
      {t(`plan.status.${status}`)}
    </Text>
  );
}

const styles = StyleSheet.create({
  status: { fontSize: fontSizes.small, fontWeight: '700' },
});
