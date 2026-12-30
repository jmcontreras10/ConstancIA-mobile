import { firstOfMonth } from '@/shared/dates/localDay';
import type { MeasurementDay } from '@/shared/types/measurement';

import { boxesOf, checkDraft, countLogged, measurementLimitTexts, toDraft } from './measurements';

const day = (values: MeasurementDay['values']): MeasurementDay => ({
  _id: '1',
  date: '2026-12-01',
  values,
});
const cm = (value: number) => ({ value, unit: 'cm' as const });
const inCm = () => 'cm' as const;

test('counts what has a value in the month, on any day and with any side', () => {
  const days = [
    day([{ type: 'waist', size: cm(84) }]),
    day([
      { type: 'calf', side: 'left', size: cm(38) },
      { type: 'neck', size: cm(38) },
    ]),
  ];
  expect(countLogged(['waist', 'calf'], days)).toBe(2);
  expect(countLogged(['waist', 'chest'], days)).toBe(1);
  expect(countLogged([], days)).toBe(0);
  expect(firstOfMonth('2026-12-31')).toBe('2026-12-01');
});

test('only some measurements have two boxes', () => {
  expect(boxesOf('calf').map(({ side }) => side)).toEqual(['right', 'left']);
  expect(boxesOf('waist')).toEqual([{ id: 'waist', type: 'waist' }]);
});

test('checks only what is chosen, and one side can be left empty', () => {
  const draft = toDraft(null, inCm, 'es');
  draft['calf-left'] = { text: '38,5', unit: 'cm' };
  draft.neck = { text: 'abc', unit: 'cm' };
  expect(checkDraft(['calf'], draft, null)).toEqual({
    invalid: [],
    changes: [
      { type: 'calf', side: 'right' },
      { type: 'calf', side: 'left', size: cm(38.5) },
    ],
    nothing: false,
    removing: false,
    empty: false,
  });
  expect(checkDraft(['neck'], draft, null).invalid).toEqual(['neck']);
  expect(checkDraft(['waist'], draft, null)).toMatchObject({ nothing: true, empty: true });
});

test('emptying a saved box removes it', () => {
  const saved = day([{ type: 'waist', size: { value: 33, unit: 'in' } }]);
  const draft = toDraft(saved, inCm, 'en');
  expect(draft.waist).toEqual({ text: '33', unit: 'in' });
  draft.waist = { ...draft.waist, text: ' ' };
  expect(checkDraft(['waist'], draft, saved)).toMatchObject({
    changes: [{ type: 'waist' }],
    removing: true,
    empty: true,
    nothing: false,
  });
});

test('the limits of the message are accepted in both units', () => {
  expect(measurementLimitTexts('cm', 'en')).toEqual({ min: '10', max: '250', unit: 'cm' });
  const inches = measurementLimitTexts('in', 'en');
  for (const text of [inches.min, inches.max]) {
    const draft = { ...toDraft(null, inCm, 'en'), waist: { text, unit: 'in' as const } };
    expect(checkDraft(['waist'], draft, null).invalid).toEqual([]);
  }
  for (const text of ['9.9', '250.1', '-3', '0']) {
    const draft = { ...toDraft(null, inCm, 'en'), waist: { text, unit: 'cm' as const } };
    expect(checkDraft(['waist'], draft, null).invalid).toEqual(['waist']);
  }
});
