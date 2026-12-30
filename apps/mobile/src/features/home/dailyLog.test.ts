import { hasEntry, isLogged, type LogItem } from '@/shared/dailyLogs/logItems';
import { limitTexts } from '@/shared/quantity/limits';
import type { DailyLog } from '@/shared/types/dailyLog';

import { checkDraft, type LogDraft, savedText, toDraft } from './dailyLog';

const empty = toDraft(null, 'kg', 'en');
const check = (item: LogItem, changes: Partial<LogDraft>) =>
  checkDraft(item, { ...empty, ...changes });
const valid = (changes: object) => ({ status: 'valid', changes });
const day = (values: Partial<DailyLog>): DailyLog => ({ _id: 'd1', date: '2026-12-03', ...values });

test('74.5 and 74,5 are the same weight, in the unit chosen', () => {
  const weight = { value: 74.5, unit: 'kg' };
  expect(check('weight', { weight: '74.5' })).toEqual(valid({ weight }));
  expect(check('weight', { weight: '74,5' })).toEqual(valid({ weight }));
  expect(check('weight', { weight: '165', weightUnit: 'lb' })).toEqual(
    valid({ weight: { value: 165, unit: 'lb' } }),
  );
});

test.each([
  ['weight', { weight: '20' }, true],
  ['weight', { weight: '19.9' }, false],
  ['weight', { weight: '400' }, true],
  ['weight', { weight: '745' }, false],
  ['weight', { weight: '745', weightUnit: 'lb' }, true],
  ['weight', { weight: '44', weightUnit: 'lb' }, false],
  ['weight', { weight: 'heavy' }, false],
  ['sleep', { hours: '24' }, true],
  ['sleep', { hours: '24', minutes: '1' }, false],
  ['sleep', { hours: '7', minutes: '60' }, false],
  ['sleep', { hours: '0', minutes: '0' }, false],
  ['sleep', { hours: '7.5' }, false],
  ['nutrition', { kcal: '20000', proteinG: '1000' }, true],
  ['nutrition', { kcal: '20001' }, false],
  ['nutrition', { proteinG: '1001' }, false],
  ['steps', { steps: '0' }, true],
  ['steps', { steps: '200000' }, true],
  ['steps', { steps: '200001' }, false],
  ['steps', { steps: '10.000' }, false],
  ['steps', { steps: '-5' }, false],
] as const)('%s with %j is accepted: %s', (item, changes, accepted) => {
  expect(check(item, changes).status).toBe(accepted ? 'valid' : 'invalid');
});

test('sleep is saved in minutes, and either box can be empty', () => {
  expect(check('sleep', { hours: '7', minutes: '20' })).toEqual(valid({ sleepMinutes: 440 }));
  expect(check('sleep', { hours: '8' })).toEqual(valid({ sleepMinutes: 480 }));
  expect(check('sleep', { minutes: '45' })).toEqual(valid({ sleepMinutes: 45 }));
});

test('nutrition can have only one value, and is complete with both', () => {
  expect(check('nutrition', { kcal: '2300' })).toEqual(valid({ nutrition: { kcal: 2300 } }));
  expect(check('nutrition', { kcal: 'a', proteinG: '9999' })).toEqual({
    status: 'invalid',
    fields: ['kcal', 'proteinG'],
  });

  const partial = day({ nutrition: { kcal: 2300 } });
  expect([hasEntry('nutrition', partial), isLogged('nutrition', partial)]).toEqual([true, false]);
  expect(isLogged('nutrition', day({ nutrition: { kcal: 0, proteinG: 0 } }))).toBe(true);
});

test('a form without anything written is empty', () => {
  for (const item of ['weight', 'sleep', 'nutrition', 'steps'] as const) {
    expect(check(item, {})).toEqual({ status: 'empty' });
  }
});

test('saved values are shown in the language, and the weight in its own unit', () => {
  const log = day({
    weight: { value: 74.5, unit: 'lb' },
    sleepMinutes: 440,
    nutrition: { kcal: 12300, proteinG: 145 },
    steps: 0,
  });
  expect(savedText('weight', log, 'en')).toBe('74.5 lb');
  expect(savedText('weight', log, 'es')).toBe('74,5 lb');
  expect(savedText('sleep', log, 'en')).toBe('7 h 20 min');
  expect(savedText('nutrition', log, 'en')).toBe('12,300 kcal · 145 g');
  expect(savedText('nutrition', log, 'es')).toBe('12.300 kcal · 145 g');
  expect(savedText('steps', log, 'en')).toBe('0');
  expect(savedText('steps', null, 'en')).toBeNull();
});

test('saved values go back to the fields, and a new weight starts in the given unit', () => {
  const log = day({ weight: { value: 74.5, unit: 'kg' }, sleepMinutes: 440, steps: 12000 });
  expect(toDraft(log, 'lb', 'es')).toMatchObject({
    weight: '74,5',
    weightUnit: 'kg',
    hours: '7',
    minutes: '20',
    steps: '12000',
  });
  expect(toDraft(null, 'lb', 'es').weightUnit).toBe('lb');
});

test('the weight limits are written in the chosen unit', () => {
  expect(limitTexts('weight', 'kg', 'en')).toEqual({ min: '20', max: '400', unit: 'kg' });
  expect(limitTexts('weight', 'lb', 'es')).toEqual({ min: '44,1', max: '881,8', unit: 'lb' });
});
