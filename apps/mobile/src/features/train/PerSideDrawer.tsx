import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';

import { Drawer } from '@/shared/components/Drawer';
import { fontSizes } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

export function PerSideDrawer() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Drawer title={t('workout.perSide')}>
      <Text style={[styles.text, { color: colors.text }]}>{t('workout.perSideHelp')}</Text>
      <Text style={[styles.text, { color: colors.textMuted }]}>{t('workout.perSideNote')}</Text>
    </Drawer>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
});
