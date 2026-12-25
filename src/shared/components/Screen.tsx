import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = {
  title: string;
  children: ReactNode;
  /** For a screen opened over the tabs: shows an arrow to leave it. */
  onBack?: () => void;
  /** A button at the end of the title, which gets smaller to leave it room. */
  action?: { title: string; onPress: () => void };
  /** Stays at the bottom while the content scrolls. */
  footer?: ReactNode;
};

/** The common frame of every screen: background, safe area and title. */
export function Screen({ title, children, onBack, action, footer }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <SafeAreaView
      edges={onBack ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('navigation.back')}
              hitSlop={spacing.md}
              onPress={onBack}
              style={styles.back}
            >
              <Ionicons name="chevron-back" size={28} color={colors.accent} />
            </Pressable>
          ) : null}
          <Text
            accessibilityRole="header"
            style={[styles.title, action && styles.smallTitle, { color: colors.text }]}
          >
            {title}
          </Text>
          {action ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={spacing.md}
              onPress={action.onPress}
              style={styles.action}
            >
              <Text style={[styles.actionTitle, { color: colors.accent }]}>{action.title}</Text>
            </Pressable>
          ) : null}
        </View>
        {children}
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { borderColor: colors.border }]}>{footer}</View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flexShrink: 1, fontSize: fontSizes.title, fontWeight: '700' },
  smallTitle: { fontSize: fontSizes.heading },
  action: { marginLeft: 'auto' },
  actionTitle: { fontSize: fontSizes.body, fontWeight: '600' },
  footer: { paddingHorizontal: spacing.lg, borderTopWidth: StyleSheet.hairlineWidth },
  back: { marginLeft: -spacing.sm },
});
