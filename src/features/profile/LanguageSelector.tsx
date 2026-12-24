import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { languages } from '@/shared/i18n';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

export function LanguageSelector() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>{t('profile.language')}</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('profile.language')}
        style={[styles.options, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        {languages.map(({ code, name }) => {
          const selected = i18n.language === code;
          return (
            <Pressable
              key={code}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => void i18n.changeLanguage(code)}
              style={[styles.option, selected && { backgroundColor: colors.accent }]}
            >
              <Text style={[styles.name, { color: selected ? colors.onAccent : colors.text }]}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { fontSize: fontSizes.body, fontWeight: '600' },
  options: {
    flexDirection: 'row',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.md,
    padding: spacing.xs,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radii.md - spacing.xs,
  },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
});
