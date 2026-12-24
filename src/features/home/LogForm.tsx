import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { Field } from '@/shared/components/Field';
import { QuantityInput } from '@/shared/components/QuantityInput';
import { TextBox } from '@/shared/components/TextBox';
import type { LocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { dailyLogsRepo } from '@/shared/repositories/dailyLogsRepo';
import { useSave } from '@/shared/repositories/useSave';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { DailyLog } from '@/shared/types/dailyLog';
import type { Weight } from '@/shared/types/quantity';

import {
  checkDraft,
  hasEntry,
  limitTexts,
  type LogDraft,
  type LogField,
  type LogItem,
  removal,
  toDraft,
} from './dailyLog';

type Props = {
  item: LogItem;
  day: LocalDay;
  log: DailyLog | null;
  unit: Weight['unit'];
  onSaved: (removed: boolean) => void;
};

/** The fields of one row for one day. Saving them empty removes what that day had. */
export function LogForm({ item, day, log, unit, onSaved }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const save = useSave();
  const [draft, setDraft] = useState(() => toDraft(log, unit, language));
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const checked = checkDraft(item, draft);
  const removing = checked.status === 'empty' && hasEntry(item, log);
  const edit = (changes: Partial<LogDraft>) => setDraft((current) => ({ ...current, ...changes }));

  const errorOf = (field: LogField) =>
    showErrors && checked.status === 'invalid' && checked.fields.includes(field)
      ? t(`log.errors.${field}`, limitTexts(field, draft.weightUnit, language))
      : undefined;

  async function onSave() {
    if (saving) return;
    if (checked.status === 'invalid' || (checked.status === 'empty' && !removing)) {
      setShowErrors(true);
      return;
    }
    const changes = checked.status === 'valid' ? checked.changes : removal(item);
    setSaving(true);
    const saved = await save(() => dailyLogsRepo.update(day, changes));
    setSaving(false);
    if (saved) onSaved(removing);
  }

  const wholeNumber = (field: 'kcal' | 'proteinG' | 'steps') => (
    <NumberField
      label={t(`log.fields.${field}`)}
      text={draft[field]}
      onChangeText={(text) => edit({ [field]: text })}
      error={errorOf(field)}
    />
  );

  return (
    <View style={styles.form}>
      {item === 'weight' ? (
        <QuantityInput
          kind="weight"
          label={t('log.fields.weight')}
          text={draft.weight}
          unit={draft.weightUnit}
          onChangeText={(weight) => edit({ weight })}
          onChangeUnit={(weightUnit) => edit({ weightUnit })}
          error={errorOf('weight')}
        />
      ) : null}
      {item === 'sleep' ? (
        <Field label={t('log.fields.sleep')} error={errorOf('sleep')}>
          <View style={styles.pair}>
            <View style={styles.half}>
              <NumberField
                label={t('log.fields.hours')}
                text={draft.hours}
                onChangeText={(hours) => edit({ hours })}
              />
            </View>
            <View style={styles.half}>
              <NumberField
                label={t('log.fields.minutes')}
                text={draft.minutes}
                onChangeText={(minutes) => edit({ minutes })}
              />
            </View>
          </View>
        </Field>
      ) : null}
      {item === 'nutrition' ? (
        <>
          {wholeNumber('kcal')}
          {wholeNumber('proteinG')}
        </>
      ) : null}
      {item === 'steps' ? wholeNumber('steps') : null}

      {item === 'weight' || item === 'nutrition' ? (
        <Text style={[styles.note, { color: colors.textMuted }]}>{t(`log.${item}.hint`)}</Text>
      ) : null}
      {removing ? (
        <Text style={[styles.note, { color: colors.textMuted }]}>{t('log.removeHint')}</Text>
      ) : null}
      {showErrors && checked.status === 'empty' && !removing ? (
        <Text accessibilityRole="alert" style={[styles.note, { color: colors.error }]}>
          {t('log.errors.empty')}
        </Text>
      ) : null}
      <Button title={t('log.save')} onPress={() => void onSave()} />
    </View>
  );
}

type NumberFieldProps = {
  label: string;
  text: string;
  onChangeText: (text: string) => void;
  error?: string;
};

function NumberField({ label, text, onChangeText, error }: NumberFieldProps) {
  return (
    <Field label={label} error={error}>
      <TextBox
        accessibilityLabel={label}
        inputMode="numeric"
        value={text}
        onChangeText={onChangeText}
        invalid={Boolean(error)}
      />
    </Field>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  pair: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  note: { fontSize: fontSizes.small },
});
