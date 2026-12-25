import { useTranslation } from 'react-i18next';
import { InputAccessoryView, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

/**
 * A bar above the iOS keyboard with a button to close it. The number pad and the boxes with
 * several lines have no key for that. Android does not need it: its back gesture does it.
 */
export function KeyboardBar({ id }: { id: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.anchor}>
      <InputAccessoryView nativeID={id} backgroundColor={colors.surface}>
        <View style={[styles.bar, { borderColor: colors.border }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('keyboard.close')}
            onPress={Keyboard.dismiss}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Text style={[styles.title, { color: colors.accent }]}>{t('date.done')}</Text>
          </Pressable>
        </View>
      </InputAccessoryView>
    </View>
  );
}

const styles = StyleSheet.create({
  // iOS moves the bar to the keyboard, but the view it leaves here can become visible when React
  // Native reuses it, such as when a form is replaced by another. Clipped to nothing, it cannot
  // cover the field.
  anchor: { position: 'absolute', width: 0, height: 0, overflow: 'hidden' },
  bar: { alignItems: 'flex-end', borderTopWidth: StyleSheet.hairlineWidth },
  button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.lg },
  pressed: { opacity: 0.6 },
  title: { fontSize: fontSizes.body, fontWeight: '600' },
});
