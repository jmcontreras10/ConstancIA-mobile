import { type ReactNode, type Ref, useImperativeHandle, useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Weight } from '@/shared/types/quantity';
import type { WorkoutSet } from '@/shared/types/workout';

import { SetBoxes } from './SetBoxes';
import type { Method } from './setDraft';
import { useSetDraft } from './useSetDraft';

/** To save what is written from outside of the form. */
export type SetFormHandle = {
  /** False when it is not valid or could not be saved. With nothing written, there is nothing to do. */
  saveWritten: () => Promise<boolean>;
};

type Props = {
  ref?: Ref<SetFormHandle>;
  title: string;
  /** What the plan asks for in this set. */
  planned?: string;
  saveTitle: string;
  method: Method;
  /** The unit a weight starts in. */
  unit: Weight['unit'];
  /** The set being corrected, or null for a new one. */
  set: WorkoutSet | null;
  /** Shown in gray, and saved when its box is left empty. */
  suggestion: WorkoutSet | null;
  onSave: (set: WorkoutSet) => Promise<boolean>;
  children?: ReactNode;
};

export function SetForm(props: Props) {
  const { ref, title, planned, saveTitle, method, unit, set, suggestion, onSave, children } = props;
  const { colors } = useTheme();
  const [saving, setSaving] = useState(false);
  const boxes = useSetDraft({ method, unit, set, suggestion });

  async function submit() {
    if (saving) return false;
    const checked = boxes.check();
    if (!checked) return false;
    Keyboard.dismiss();
    setSaving(true);
    // Once saved, another form takes its place, so a second tap never saves the set twice.
    const saved = await onSave(checked);
    if (!saved) setSaving(false);
    return saved;
  }

  useImperativeHandle(ref, () => ({
    saveWritten: async () => !boxes.isWritten() || submit(),
  }));

  return (
    <View style={styles.form}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {planned ? (
          <Text style={[styles.planned, { color: colors.textMuted }]}>{planned}</Text>
        ) : null}
      </View>
      <SetBoxes method={method} boxes={boxes} />
      <Button title={saveTitle} onPress={() => void submit()} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.md,
  },
  title: { fontSize: fontSizes.heading, fontWeight: '700' },
  planned: { fontSize: fontSizes.body },
});
