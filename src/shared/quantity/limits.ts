import type { Language } from '@/shared/i18n/languages';
import { bodyWeightLimits, logLimits } from '@/shared/types/dailyLog';
import type { Weight } from '@/shared/types/quantity';

import { convert, formatNumber, formatWhole } from './quantity';

/** The values of a day that have limits. */
export type LogField = 'weight' | 'sleep' | 'kcal' | 'proteinG' | 'steps';

/** The numbers for the message that says which values a field accepts. */
export function limitTexts(field: LogField, unit: Weight['unit'], language: Language) {
  if (field === 'weight') {
    const text = (limit: Weight) => formatNumber(convert(limit, unit).value, language, 1);
    return { min: text(bodyWeightLimits.min), max: text(bodyWeightLimits.max), unit };
  }
  const { min, max } = logLimits[field === 'sleep' ? 'sleepMinutes' : field];
  return { min: formatWhole(min, language), max: formatWhole(max, language) };
}
