import { type ComponentRef, useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  InputAccessoryView,
  Keyboard,
  Platform,
  StyleSheet,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { LinkButton } from './LinkButton';

type Props = Omit<TextInputProps, 'style'> & {
  invalid?: boolean;
  grow?: boolean;
  inset?: number;
  /** For a tall box: what its Done button does, besides closing the keyboard. */
  onDone?: () => void;
};

const isIOS = Platform.OS === 'ios';

/**
 * The number pads of iOS have no key to close them. This other keyboard of the phone has the
 * numbers and that key. It also has letters, so what is not part of a number is left out.
 */
const iosNumbers = (onChangeText: TextInputProps['onChangeText']): TextInputProps => ({
  inputMode: undefined,
  keyboardType: 'numbers-and-punctuation',
  returnKeyType: 'done',
  // Without them, it would suggest words above the numbers.
  autoCorrect: false,
  spellCheck: false,
  onChangeText: (text) => onChangeText?.(text.replace(/[^\d.,]/g, '')),
});

/**
 * `grow` makes it fill the free space of its row, and `inset` leaves room at the start, such as for
 * an icon drawn over it.
 */
export function TextBox(props: Props) {
  const { invalid = false, grow = false, inset, multiline, onDone, autoFocus, ...input } = props;
  const { colors, isDark } = useTheme();
  const barId = useId();
  const isNumber = input.inputMode === 'decimal' || input.inputMode === 'numeric';
  // In a tall box the return key adds a line, so closing the keyboard needs its own button.
  const hasBar = isIOS && multiline;
  const box = useRef<ComponentRef<typeof TextInput>>(null);

  // Focused any sooner, iOS would open the keyboard without the bar.
  useEffect(() => {
    if (autoFocus) box.current?.focus();
  }, [autoFocus]);

  return (
    <>
      <TextInput
        ref={box}
        {...input}
        {...(isIOS && isNumber && iosNumbers(input.onChangeText))}
        inputAccessoryViewID={hasBar ? barId : undefined}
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
      {hasBar ? <KeyboardBar id={barId} onDone={onDone} /> : null}
    </>
  );
}

/** Above the keyboard, and solid: what is behind it cannot be tapped, so it must not be seen. */
function KeyboardBar({ id, onDone }: { id: string; onDone?: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.leftover}>
      <InputAccessoryView nativeID={id} backgroundColor={colors.surface}>
        <View style={[styles.bar, { borderColor: colors.border }]}>
          <LinkButton
            title={t('date.done')}
            onPress={() => {
              Keyboard.dismiss();
              onDone?.();
            }}
          />
        </View>
      </InputAccessoryView>
    </View>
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
  bar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  // iOS moves the bar to the keyboard, but leaves an empty box with its color where it was. It is
  // hidden at first, and React Native shows it when the screen is opened again. No size, no box.
  leftover: { position: 'absolute', width: 0, height: 0, overflow: 'hidden' },
  grow: { flex: 1 },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
});
