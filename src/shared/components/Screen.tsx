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
};

/** The common frame of every screen: background, safe area and title. */
export function Screen({ title, children, onBack }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <SafeAreaView
      edges={onBack ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <ScrollView
        automaticallyAdjustKeyboardInsets
        // Not "interactive": dragging the keyboard together with KeyboardBar freezes the app.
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
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            {title}
          </Text>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  back: { marginLeft: -spacing.sm },
  title: { flexShrink: 1, fontSize: fontSizes.title, fontWeight: '700' },
});
