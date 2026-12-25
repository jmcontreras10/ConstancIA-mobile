import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/shared/i18n';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { DailyLog } from '@/shared/types/dailyLog';

import { isLogged, type LogItem, savedText } from './dailyLog';

const icons = {
  weight: 'scale-outline',
  sleep: 'moon-outline',
  nutrition: 'nutrition-outline',
  steps: 'footsteps-outline',
} as const;

type Props = { item: LogItem; log: DailyLog | null; first: boolean };

/** Gray with the suggested time until it is logged, then green with the value and a check. */
export function ChecklistRow({ item, log, first }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const router = useRouter();

  const name = t(`log.${item}.name`);
  const time = t(`log.${item}.time`);
  const logged = isLogged(item, log);
  const saved = savedText(item, log, language);
  const color = logged ? colors.success : colors.textMuted;

  let missing: string | null = null;
  if (saved && !logged) {
    const key = log?.nutrition?.kcal === undefined ? 'kcalMissing' : 'proteinMissing';
    missing = t(`log.nutrition.${key}`);
  }
  const spoken = saved ? [saved, missing].filter(Boolean).join(' · ') : t('log.pending', { time });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityValue={{ text: spoken }}
      onPress={() => router.navigate({ pathname: '/log/[item]', params: { item } })}
      style={({ pressed }) => [
        styles.row,
        !first && [styles.divider, { borderColor: colors.border }],
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={icons[item]} size={22} color={logged ? colors.text : colors.textMuted} />
      <View style={styles.texts}>
        <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
        {missing ? (
          <Text style={[styles.small, { color: colors.textMuted }]}>{missing}</Text>
        ) : null}
      </View>
      <Text style={[styles.status, saved ? styles.value : styles.small, { color }]}>
        {saved ?? time}
      </Text>
      <Ionicons name={logged ? 'checkmark' : 'chevron-forward'} size={20} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  texts: { flexGrow: 1, flexShrink: 0, marginLeft: spacing.xs },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  small: { fontSize: fontSizes.small },
  status: { flexShrink: 1, textAlign: 'right' },
  value: { fontSize: fontSizes.body, fontWeight: '600' },
});
