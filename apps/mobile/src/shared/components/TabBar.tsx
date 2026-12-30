import Ionicons from '@expo/vector-icons/Ionicons';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** One entry per file in app/(tabs). The order on screen is set in its _layout.tsx. */
const tabs = {
  index: { label: 'tabs.home', icon: 'home-outline', activeIcon: 'home' },
  plan: { label: 'tabs.plan', icon: 'calendar-outline', activeIcon: 'calendar' },
  train: { label: 'tabs.train', icon: 'barbell', activeIcon: 'barbell' },
  progress: { label: 'tabs.progress', icon: 'stats-chart-outline', activeIcon: 'stats-chart' },
  profile: { label: 'tabs.profile', icon: 'person-outline', activeIcon: 'person' },
} as const;

/** The bottom bar. Train is in the center and larger than the others. */
export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const tab = tabs[route.name as keyof typeof tabs];
        const focused = state.index === index;
        const isTrain = route.name === 'train';
        const color = focused ? colors.accent : colors.textMuted;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={t(tab.label)}
            accessibilityState={{ selected: focused }}
            onPress={onPress}
            style={styles.tab}
          >
            {isTrain ? (
              <View style={[styles.trainButton, { backgroundColor: colors.accent }]}>
                <Ionicons name={tab.icon} size={TRAIN_ICON_SIZE} color={colors.onAccent} />
              </View>
            ) : (
              <Ionicons name={focused ? tab.activeIcon : tab.icon} size={ICON_SIZE} color={color} />
            )}
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
              style={[styles.label, focused && styles.labelFocused, { color }]}
            >
              {t(tab.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const ICON_SIZE = 24;
const TRAIN_ICON_SIZE = 32;
const TRAIN_BUTTON_SIZE = 60;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
  },
  tab: { flex: 1, alignItems: 'center', gap: spacing.xs },
  trainButton: {
    width: TRAIN_BUTTON_SIZE,
    height: TRAIN_BUTTON_SIZE,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: fontSizes.caption },
  labelFocused: { fontWeight: '700' },
});
