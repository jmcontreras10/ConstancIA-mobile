import type { LocalDay } from '@/shared/dates/localDay';
import type { Language } from '@/shared/i18n/languages';
import { convert, formatNumber, parseNumber } from '@/shared/quantity/quantity';
import {
  dateOfBirthSchema,
  heightLimits,
  heightSchema,
  nameSchema,
  type Profile,
} from '@/shared/types/profile';
import type { Length } from '@/shared/types/quantity';

/** What is written in the fields, before checking it. */
export type ProfileDraft = {
  name: string;
  dateOfBirth: LocalDay | null;
  heightText: string;
  heightUnit: Length['unit'];
  description: string;
};

export type ProfileValues = Pick<Profile, 'name' | 'dateOfBirth' | 'height' | 'description'>;

/** Each error is the key of its message, inside "profile.errors". */
export type ProfileErrors = {
  name?: 'name';
  dateOfBirth?: 'dateOfBirth' | 'dateOfBirthRange';
  height?: 'height' | 'heightRange';
};

export const emptyDraft: ProfileDraft = {
  name: '',
  dateOfBirth: null,
  heightText: '',
  heightUnit: 'cm',
  description: '',
};

export function toDraft(values: ProfileValues, language: Language): ProfileDraft {
  return {
    name: values.name,
    dateOfBirth: values.dateOfBirth,
    heightText: formatNumber(values.height.value, language),
    heightUnit: values.height.unit,
    description: values.description ?? '',
  };
}

type Checked = { values: ProfileValues; errors: null } | { values: null; errors: ProfileErrors };

export function checkDraft(draft: ProfileDraft): Checked {
  const errors: ProfileErrors = {};

  const name = nameSchema.safeParse(draft.name);
  if (!name.success) errors.name = 'name';

  const dateOfBirth = dateOfBirthSchema.safeParse(draft.dateOfBirth);
  if (!dateOfBirth.success) {
    errors.dateOfBirth = draft.dateOfBirth ? 'dateOfBirthRange' : 'dateOfBirth';
  }

  const height = heightSchema.safeParse({
    value: parseNumber(draft.heightText),
    unit: draft.heightUnit,
  });
  if (!height.success) errors.height = draft.heightText.trim() ? 'heightRange' : 'height';

  if (!name.success || !dateOfBirth.success || !height.success) return { values: null, errors };

  return {
    values: {
      name: name.data,
      dateOfBirth: dateOfBirth.data,
      height: height.data,
      description: draft.description.trim() || undefined,
    },
    errors: null,
  };
}

/** The shortest and tallest heights accepted, written in the chosen unit. */
export function heightLimitTexts(unit: Length['unit'], language: Language) {
  const text = (limit: Length) => formatNumber(convert(limit, unit).value, language, 1);
  return { min: text(heightLimits.min), max: text(heightLimits.max), unit };
}
