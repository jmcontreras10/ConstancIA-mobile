import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { Field } from '@/shared/components/Field';
import { LinkButton } from '@/shared/components/LinkButton';
import { TextBox } from '@/shared/components/TextBox';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { workoutTextLimits } from '@/shared/types/workout';

type Props = {
  saved: string | undefined;
  onSave: (comment: string | undefined) => Promise<boolean>;
};

/** The optional comment of an exercise. Its box only appears when it is being written. */
export function CommentField({ saved, onSave }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [text, setText] = useState<string | null>(null);

  async function onPress() {
    Keyboard.dismiss();
    if (await onSave(text?.trim() || undefined)) setText(null);
  }

  if (text !== null) {
    return (
      <Field label={t('workout.comment')}>
        <TextBox
          multiline
          autoFocus
          accessibilityLabel={t('workout.comment')}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => void onPress()}
          maxLength={workoutTextLimits.comment}
        />
        <Button secondary title={t('workout.saveComment')} onPress={() => void onPress()} />
      </Field>
    );
  }

  return saved ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('workout.comment')}
      accessibilityValue={{ text: saved }}
      onPress={() => setText(saved)}
    >
      <View style={styles.saved}>
        <Text style={[styles.label, { color: colors.text }]}>{t('workout.comment')}</Text>
        <Text style={[styles.text, { color: colors.textMuted }]}>{saved}</Text>
      </View>
    </Pressable>
  ) : (
    <LinkButton icon="add" title={t('workout.addComment')} onPress={() => setText('')} />
  );
}

const styles = StyleSheet.create({
  saved: { gap: spacing.xs, minHeight: 44 },
  label: { fontSize: fontSizes.body, fontWeight: '600' },
  text: { fontSize: fontSizes.body },
});
