import { useTranslation } from 'react-i18next';

import { DateInput } from '@/shared/components/DateInput';
import { Field } from '@/shared/components/Field';
import { QuantityInput } from '@/shared/components/QuantityInput';
import { TextBox } from '@/shared/components/TextBox';
import { toLocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { oldestDateOfBirth } from '@/shared/types/profile';

import { heightLimitTexts } from './profileForm';
import type { ProfileForm } from './useProfileForm';

/** The fields that onboarding and Profile share. */
export function ProfileFields({ form }: { form: ProfileForm }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { draft, errors, edit } = form;

  return (
    <>
      <Field label={t('profile.name')} error={errors.name && t(`profile.errors.${errors.name}`)}>
        <TextBox
          accessibilityLabel={t('profile.name')}
          autoCapitalize="words"
          autoCorrect={false}
          value={draft.name}
          onChangeText={(name) => edit({ name })}
          invalid={Boolean(errors.name)}
        />
      </Field>
      <DateInput
        yearFirst
        label={t('profile.dateOfBirth')}
        value={draft.dateOfBirth}
        onChange={(dateOfBirth) => edit({ dateOfBirth })}
        min={oldestDateOfBirth}
        max={toLocalDay(new Date())}
        startOn="2000-01-01"
        error={errors.dateOfBirth && t(`profile.errors.${errors.dateOfBirth}`)}
      />
      <QuantityInput
        kind="length"
        label={t('profile.height')}
        text={draft.heightText}
        unit={draft.heightUnit}
        onChangeText={(heightText) => edit({ heightText })}
        onChangeUnit={(heightUnit) => edit({ heightUnit })}
        error={
          errors.height &&
          t(`profile.errors.${errors.height}`, heightLimitTexts(draft.heightUnit, language))
        }
      />
      <Field label={t('profile.description')}>
        <TextBox
          multiline
          accessibilityLabel={t('profile.description')}
          value={draft.description}
          onChangeText={(description) => edit({ description })}
        />
      </Field>
    </>
  );
}
