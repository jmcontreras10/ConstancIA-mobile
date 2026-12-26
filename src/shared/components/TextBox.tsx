import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = Omit<TextInputProps, 'style'> & { invalid?: boolean; grow?: boolean; inset?: number };

/**
 * `grow` makes it fill the free space of its row, and `inset` leaves room at the start, such as for
 * an icon drawn over it.
 */
export function TextBox({ invalid = false, grow = false, inset, multiline, ...props }: Props) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();

  return (
    <TextInput
      // In a tall box the return key would add a line, and nothing would close the keyboard.
      {...(multiline && { returnKeyType: 'done', submitBehavior: 'blurAndSubmit' })}
      {...props}
      // iOS shows its own bar with this button above the number pads, which have no return key.
      inputAccessoryViewButtonLabel={t('date.done')}
      multiline={multiline}
      keyboardAppearance={isDark ? 'dark' : 'light'}
      placeholderTextColor={colors.textMuted}
      selectionColor={colors.accent}
      style={[
        styles.box,
        grow && styles.grow,
        multiline && styles.multiline,
        inset !== undefined && { paddingLeft: inset },
        {
          color: colors.text,
          backgroundColor: colors.surface,
          borderColor: invalid ? colors.error : colors.border,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  box: {
    fontSize: fontSizes.body,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.md,
  },
  grow: { flex: 1 },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
});
