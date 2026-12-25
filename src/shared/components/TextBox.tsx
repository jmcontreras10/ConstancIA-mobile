import { useId } from 'react';
import { Platform, StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { KeyboardBar } from './KeyboardBar';

type Props = Omit<TextInputProps, 'style'> & { invalid?: boolean; grow?: boolean };

/** `grow` makes it fill the free space of its row. */
export function TextBox({ invalid = false, grow = false, multiline, ...props }: Props) {
  const { colors, isDark } = useTheme();
  const barId = useId();
  const isIos = Platform.OS === 'ios';

  return (
    <>
      <TextInput
        {...props}
        inputAccessoryViewID={isIos ? barId : undefined}
        multiline={multiline}
        keyboardAppearance={isDark ? 'dark' : 'light'}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.accent}
        style={[
          styles.box,
          grow && styles.grow,
          multiline && styles.multiline,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: invalid ? colors.error : colors.border,
          },
        ]}
      />
      {isIos ? <KeyboardBar id={barId} /> : null}
    </>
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
