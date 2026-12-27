import type { LocalDay } from '@/shared/dates/localDay';
import type { Language } from '@/shared/i18n/languages';
import { convert, formatNumber, parseNumber } from '@/shared/quantity/quantity';
import type { MeasurementChange } from '@/shared/repositories/measurementsRepo';
import {
  hasSides,
  type MeasurementDay,
  measurementLimits,
  measurementSizeSchema,
  type MeasurementType,
  measurementTypes,
  type Side,
  sides,
} from '@/shared/types/measurement';
import type { Length } from '@/shared/types/quantity';

/** The ones already marked the first time. */
export const suggestedMeasurements: MeasurementType[] = [
  'biceps',
  'chest',
  'waist',
  'thigh',
  'calf',
];

export const firstOfMonth = (day: LocalDay): LocalDay => `${day.slice(0, 7)}-01`;

/** How many of the chosen ones have a value in these days. One side is enough. */
export function countLogged(chosen: MeasurementType[], days: MeasurementDay[]): number {
  const logged = new Set(days.flatMap(({ values }) => values.map(({ type }) => type)));
  return chosen.filter((type) => logged.has(type)).length;
}

/** One box of the form. The ones without sides have a single one. */
export type Box = { id: string; type: MeasurementType; side?: Side };

export const boxesOf = (type: MeasurementType): Box[] =>
  hasSides(type)
    ? sides.map((side) => ({ id: `${type}-${side}`, type, side }))
    : [{ id: type, type }];

const sizeIn = (day: MeasurementDay | null, { type, side }: Box) =>
  day?.values.find((each) => each.type === type && each.side === side)?.size;

/** What is written in each box, before checking it. */
export type MeasurementDraft = Record<string, { text: string; unit: Length['unit'] }>;

/** Every box, also of what is not chosen, so turning one on brings back its value. */
export function toDraft(
  day: MeasurementDay | null,
  unitOf: (type: MeasurementType) => Length['unit'],
  language: Language,
): MeasurementDraft {
  return Object.fromEntries(
    measurementTypes.flatMap(boxesOf).map((box) => {
      const size = sizeIn(day, box);
      return [
        box.id,
        {
          text: size ? formatNumber(size.value, language) : '',
          unit: size?.unit ?? unitOf(box.type),
        },
      ];
    }),
  );
}

type Checked = {
  /** The boxes with something that cannot be saved. */
  invalid: string[];
  changes: MeasurementChange[];
  /** Nothing is written, and that day had nothing. */
  nothing: boolean;
  /** Something saved was emptied, so it will be removed. */
  removing: boolean;
  /** Nothing is left that day of what the form shows. */
  empty: boolean;
};

/** Checks only the chosen ones: what is hidden stays as it was. */
export function checkDraft(
  chosen: MeasurementType[],
  draft: MeasurementDraft,
  day: MeasurementDay | null,
): Checked {
  const boxes = chosen.flatMap(boxesOf);
  const invalid: string[] = [];
  const changes: MeasurementChange[] = [];
  for (const { id, type, side } of boxes) {
    const { text, unit } = draft[id];
    if (text.trim() === '') {
      changes.push({ type, side });
      continue;
    }
    const size = measurementSizeSchema.safeParse({ value: parseNumber(text), unit });
    if (size.success) changes.push({ type, side, size: size.data });
    else invalid.push(id);
  }
  const empty = invalid.length === 0 && changes.every(({ size }) => !size);
  return {
    invalid,
    changes,
    empty,
    nothing: empty && !boxes.some((box) => sizeIn(day, box)),
    removing: boxes.some((box) => sizeIn(day, box) && draft[box.id].text.trim() === ''),
  };
}

/** The smallest and largest sizes accepted, written in the chosen unit. Both are always valid. */
export function measurementLimitTexts(unit: Length['unit'], language: Language) {
  const { min, max } = measurementLimits;
  return {
    min: formatNumber(Math.ceil(convert(min, unit).value * 10) / 10, language, 1),
    max: formatNumber(Math.floor(convert(max, unit).value * 10) / 10, language, 1),
    unit,
  };
}
