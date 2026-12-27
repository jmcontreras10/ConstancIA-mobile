import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LinkButton } from '@/shared/components/LinkButton';
import { QuantityInput } from '@/shared/components/QuantityInput';
import type { LocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { measurementsRepo } from '@/shared/repositories/measurementsRepo';
import { useSave } from '@/shared/repositories/useSave';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { MeasurementDay, MeasurementType } from '@/shared/types/measurement';
import type { Length } from '@/shared/types/quantity';

import { type Box, boxesOf, checkDraft, measurementLimitTexts, toDraft } from './measurements';

type Props = {
  chosen: MeasurementType[];
  day: LocalDay;
  saved: MeasurementDay | null;
  /** The unit an empty box starts in. */
  unitOf: (type: MeasurementType) => Length['unit'];
  onSaved: (removed: boolean) => void;
};

/** The boxes of the chosen measurements for one day. Any of them can be left empty. */
export function MeasurementForm({ chosen, day, saved, unitOf, onSaved }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const router = useRouter();
  const save = useSave();
  const [draft, setDraft] = useState(() => toDraft(saved, unitOf, language));
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const checked = checkDraft(chosen, draft, saved);
  const edit = (id: string, change: Partial<(typeof draft)[string]>) =>
    setDraft((all) => ({ ...all, [id]: { ...all[id], ...change } }));

  async function onSave() {
    if (saving) return;
    if (checked.invalid.length > 0 || checked.nothing) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    const done = await save(() => measurementsRepo.update(day, checked.changes));
    setSaving(false);
    if (done) onSaved(checked.empty);
  }

  const box = ({ id, type, side }: Box) => {
    const { text, unit } = draft[id];
    const name = t(`measurements.types.${type}`);
    return (
      <View key={id} style={styles.row}>
        {side ? (
          <Text style={[styles.side, { color: colors.text }]}>
            {t(`measurements.sides.${side}`)}
          </Text>
        ) : null}
        <View style={styles.input}>
          <QuantityInput
            hideLabel
            kind="length"
            label={side ? `${name}: ${t(`measurements.sides.${side}`)}` : name}
            text={text}
            unit={unit}
            onChangeText={(value) => edit(id, { text: value })}
            onChangeUnit={(value) => edit(id, { unit: value })}
            error={
              showErrors && checked.invalid.includes(id)
                ? t('measurements.error', measurementLimitTexts(unit, language))
                : undefined
            }
          />
        </View>
      </View>
    );
  };

  const change = (
    <LinkButton
      icon="options-outline"
      title={t('measurements.change')}
      onPress={() => router.navigate('/measurements/choose')}
    />
  );

  if (chosen.length === 0) {
    return (
      <>
        <Text style={[styles.text, { color: colors.textMuted }]}>{t('measurements.none')}</Text>
        {change}
      </>
    );
  }

  return (
    <View style={styles.form}>
      <Text style={[styles.small, { color: colors.textMuted }]}>{t('measurements.reminder')}</Text>
      {chosen.map((type) => (
        <View key={type} style={styles.measurement}>
          <View>
            <Text style={[styles.name, { color: colors.text }]}>
              {t(`measurements.types.${type}`)}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {t(`measurements.where.${type}`)}
            </Text>
          </View>
          {boxesOf(type).map(box)}
        </View>
      ))}
      {checked.removing ? (
        <Text style={[styles.small, { color: colors.textMuted }]}>
          {t('measurements.removeHint')}
        </Text>
      ) : null}
      {/* The box that is wrong can be out of view, far above the button. */}
      {showErrors && (checked.nothing || checked.invalid.length > 0) ? (
        <Text accessibilityRole="alert" style={[styles.small, { color: colors.error }]}>
          {t(checked.nothing ? 'measurements.empty' : 'measurements.check')}
        </Text>
      ) : null}
      <Button title={t('log.save')} onPress={() => void onSave()} />
      {change}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  measurement: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  // As tall as the box, to be centered next to it even with an error below.
  side: { width: 84, lineHeight: 48, fontSize: fontSizes.body },
  input: { flex: 1 },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  text: { fontSize: fontSizes.body },
  small: { fontSize: fontSizes.small },
});
