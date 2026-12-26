import { formatSleep, readHours } from '@/shared/dates/hours';
import type { Language } from '@/shared/i18n/languages';
import {
  formatNumber,
  formatQuantity,
  formatWhole,
  parseNumber,
  parseWhole,
} from '@/shared/quantity/quantity';
import type { LogField } from '@/shared/quantity/limits';
import type { DailyLogChanges } from '@/shared/repositories/dailyLogsRepo';
import {
  bodyWeightSchema,
  type DailyLog,
  kcalSchema,
  proteinSchema,
  sleepMinutesSchema,
  stepsSchema,
} from '@/shared/types/dailyLog';
import type { Weight } from '@/shared/types/quantity';

/** The rows of Home, in order. */
export const logItems = ['weight', 'sleep', 'nutrition', 'steps'] as const;

export type LogItem = (typeof logItems)[number];

/** Whether that day has something saved for the row, even if it is not complete. */
export function hasEntry(item: LogItem, log: DailyLog | null): boolean {
  return log?.[item === 'sleep' ? 'sleepMinutes' : item] !== undefined;
}

/** Whether the row is green. Nutrition needs both of its values. */
export function isLogged(item: LogItem, log: DailyLog | null): boolean {
  if (item !== 'nutrition') return hasEntry(item, log);
  return log?.nutrition?.kcal !== undefined && log.nutrition.proteinG !== undefined;
}

/** What is saved, ready to show. Null when that day has nothing for the row. */
export function savedText(item: LogItem, log: DailyLog | null, language: Language) {
  if (!log) return null;
  const { weight, sleepMinutes, nutrition, steps } = log;

  switch (item) {
    case 'weight':
      return weight ? formatQuantity(weight, language) : null;
    case 'sleep':
      return sleepMinutes === undefined ? null : formatSleep(sleepMinutes);
    case 'nutrition': {
      const parts = [];
      if (nutrition?.kcal !== undefined)
        parts.push(`${formatWhole(nutrition.kcal, language)} kcal`);
      if (nutrition?.proteinG !== undefined) {
        parts.push(`${formatWhole(nutrition.proteinG, language)} g`);
      }
      return parts.length > 0 ? parts.join(' · ') : null;
    }
    case 'steps':
      return steps === undefined ? null : formatWhole(steps, language);
  }
}

/** What is written in the fields of every form, before checking it. */
export type LogDraft = {
  weight: string;
  weightUnit: Weight['unit'];
  hours: string;
  minutes: string;
  kcal: string;
  proteinG: string;
  steps: string;
};

/** `unit` is the one the weight starts in when that day has none. */
export function toDraft(log: DailyLog | null, unit: Weight['unit'], language: Language): LogDraft {
  const text = (value: number | undefined) =>
    value === undefined ? '' : formatNumber(value, language);
  const sleep = log?.sleepMinutes;

  return {
    weight: text(log?.weight?.value),
    weightUnit: log?.weight?.unit ?? unit,
    hours: text(sleep === undefined ? undefined : Math.floor(sleep / 60)),
    minutes: text(sleep === undefined ? undefined : sleep % 60),
    kcal: text(log?.nutrition?.kcal),
    proteinG: text(log?.nutrition?.proteinG),
    steps: text(log?.steps),
  };
}

type Checked =
  /** Every field is empty. */
  | { status: 'empty' }
  | { status: 'invalid'; fields: LogField[] }
  | { status: 'valid'; changes: DailyLogChanges };

const isEmpty = (text: string) => text.trim() === '';

export function checkDraft(item: LogItem, draft: LogDraft): Checked {
  switch (item) {
    case 'weight': {
      if (isEmpty(draft.weight)) return { status: 'empty' };
      const weight = bodyWeightSchema.safeParse({
        value: parseNumber(draft.weight),
        unit: draft.weightUnit,
      });
      return weight.success
        ? { status: 'valid', changes: { weight: weight.data } }
        : { status: 'invalid', fields: ['weight'] };
    }
    case 'sleep': {
      if (isEmpty(draft.hours) && isEmpty(draft.minutes)) return { status: 'empty' };
      const sleep = sleepMinutesSchema.safeParse(readHours(draft.hours, draft.minutes));
      return sleep.success
        ? { status: 'valid', changes: { sleepMinutes: sleep.data } }
        : { status: 'invalid', fields: ['sleep'] };
    }
    case 'nutrition': {
      if (isEmpty(draft.kcal) && isEmpty(draft.proteinG)) return { status: 'empty' };
      const read = (text: string) => (isEmpty(text) ? undefined : parseWhole(text));
      const kcal = kcalSchema.optional().safeParse(read(draft.kcal));
      const proteinG = proteinSchema.optional().safeParse(read(draft.proteinG));
      if (kcal.success && proteinG.success) {
        const nutrition = { kcal: kcal.data, proteinG: proteinG.data };
        return { status: 'valid', changes: { nutrition } };
      }
      const fields: LogField[] = [];
      if (!kcal.success) fields.push('kcal');
      if (!proteinG.success) fields.push('proteinG');
      return { status: 'invalid', fields };
    }
    case 'steps': {
      if (isEmpty(draft.steps)) return { status: 'empty' };
      const steps = stepsSchema.safeParse(parseWhole(draft.steps));
      return steps.success
        ? { status: 'valid', changes: { steps: steps.data } }
        : { status: 'invalid', fields: ['steps'] };
    }
  }
}

/** The change that removes a row's entry from a day. */
export function removal(item: LogItem): DailyLogChanges {
  return { [item === 'sleep' ? 'sleepMinutes' : item]: undefined };
}
