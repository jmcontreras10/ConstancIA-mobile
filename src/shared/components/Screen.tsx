import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = {
  title: string;
  children: ReactNode;
  /** For a screen opened over the tabs: shows an arrow to leave it. */
  onBack?: () => void;
  /** Where the arrow goes, written next to it. The title moves below. */
  backTitle?: string;
  /** What the title is about, in smaller text below it. */
  subtitle?: string;
  /** A button at the top right. */
  action?: { title: string; icon: ComponentProps<typeof Ionicons>['name']; onPress: () => void };
  /** Stays at the bottom while the content scrolls. */
  footer?: ReactNode;
};

/** The common frame of every screen: background, safe area and title. */
export function Screen(props: Props) {
  const { title, children, onBack, backTitle, subtitle, action, footer } = props;
  const { t } = useTranslation();
  const { colors } = useTheme();

  const back = onBack ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={backTitle ?? t('navigation.back')}
      hitSlop={spacing.md}
      onPress={onBack}
      style={styles.back}
    >
      <Ionicons name="chevron-back" size={28} color={colors.accent} />
      {backTitle ? (
        <Text numberOfLines={1} style={[styles.barText, { color: colors.accent }]}>
          {backTitle}
        </Text>
      ) : null}
    </Pressable>
  ) : null;
  const inBar = Boolean(backTitle || action);

  return (
    <SafeAreaView
      edges={onBack ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      {/* iOS makes room for the keyboard by itself, in the list. Android needs the whole screen to shrink. */}
      <KeyboardAvoidingView
        enabled={Platform.OS === 'android'}
        behavior="padding"
        style={styles.fill}
      >
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          {inBar ? (
            <View style={styles.bar}>
              {back ?? <View />}
              {action ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={action.title}
                  hitSlop={spacing.sm}
                  onPress={action.onPress}
                  style={[styles.action, { borderColor: colors.border }]}
                >
                  <Ionicons name={action.icon} size={20} color={colors.accent} />
                  <Text style={[styles.barText, { color: colors.accent }]}>{action.title}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          <View>
            <View style={styles.header}>
              {inBar ? null : back}
              <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
                {title}
              </Text>
            </View>
            {subtitle ? (
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>{subtitle}</Text>
            ) : null}
          </View>
          {children}
        </ScrollView>
        {footer ? (
          <View style={[styles.footer, { borderColor: colors.border }]}>{footer}</View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fill: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flexShrink: 1, fontSize: fontSizes.title, fontWeight: '700' },
  subtitle: { marginTop: spacing.xs, fontSize: fontSizes.small },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 44,
  },
  barText: { flexShrink: 1, fontSize: fontSizes.body, fontWeight: '600' },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radii.full,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  back: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, marginLeft: -spacing.sm },
});
