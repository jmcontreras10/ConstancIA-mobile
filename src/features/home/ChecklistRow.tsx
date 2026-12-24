import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/shared/i18n';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { DailyLog } from '@/shared/types/dailyLog';

import { isLogged, type LogItem, savedText } from './dailyLog';

type Props = { item: LogItem; log: DailyLog | null };

/** Gray with the suggested time until it is logged, then green with the value. */
export function ChecklistRow({ item, log }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const router = useRouter();

  const logged = isLogged(item, log);
  const saved = savedText(item, log, language);
  const color = logged ? colors.success : colors.textMuted;

  let status = saved ?? t('log.pending', { time: t(`log.${item}.time`) });
  if (saved && !logged) {
    const missing = log?.nutrition?.kcal === undefined ? 'kcalMissing' : 'proteinMissing';
    status = `${saved} · ${t(`log.nutrition.${missing}`)}`;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(`log.${item}.name`)}
      accessibilityValue={{ text: status }}
      onPress={() => router.navigate({ pathname: '/log/[item]', params: { item } })}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: logged ? colors.success : colors.border,
        },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={logged ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={color} />
      <View style={styles.texts}>
        <Text style={[styles.name, { color: colors.text }]}>{t(`log.${item}.name`)}</Text>
        <Text style={[styles.status, { color }, logged && styles.value]}>{status}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 72,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radii.md,
  },
  pressed: { opacity: 0.7 },
  texts: { flex: 1, gap: spacing.xs },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  status: { fontSize: fontSizes.small },
  value: { fontWeight: '600' },
});
