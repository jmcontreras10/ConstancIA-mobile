import { useTranslation } from 'react-i18next';

import { Field } from '@/shared/components/Field';
import { OptionSelector } from '@/shared/components/OptionSelector';
import { useLanguage } from '@/shared/i18n';
import { type Language, languageCodes, languageNames } from '@/shared/i18n/languages';

type Props = { onSelect: (language: Language) => void };

export function LanguageSelector({ onSelect }: Props) {
  const { t } = useTranslation();

  return (
    <Field label={t('profile.language')}>
      <OptionSelector
        label={t('profile.language')}
        options={languageCodes}
        names={languageNames}
        selected={useLanguage()}
        onSelect={onSelect}
      />
    </Field>
  );
}
