import { toLocalDay } from '@/shared/dates/localDay';

import {
  checkDraft,
  emptyDraft,
  heightLimitTexts,
  type ProfileDraft,
  toDraft,
} from './profileForm';

const complete: ProfileDraft = {
  name: ' Alex ',
  dateOfBirth: '1990-05-21',
  heightText: '70,5',
  heightUnit: 'in',
  description: '  ',
};

const errorsOf = (changes: Partial<ProfileDraft>) => checkDraft({ ...complete, ...changes }).errors;

function daysFromToday(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toLocalDay(date);
}

test('keeps the height as entered, and drops empty text', () => {
  expect(checkDraft(complete).values).toEqual({
    name: 'Alex',
    dateOfBirth: '1990-05-21',
    height: { value: 70.5, unit: 'in' },
    description: undefined,
  });
});

test('says everything that is missing', () => {
  expect(checkDraft(emptyDraft).errors).toEqual({
    name: 'name',
    dateOfBirth: 'dateOfBirth',
    height: 'height',
  });
  expect(errorsOf({ name: '   ' })).toEqual({ name: 'name' });
});

test('rejects dates of birth in the future or before 1900', () => {
  expect(errorsOf({ dateOfBirth: daysFromToday(0) })).toBeNull();
  expect(errorsOf({ dateOfBirth: daysFromToday(1) })).toEqual({ dateOfBirth: 'dateOfBirthRange' });
  expect(errorsOf({ dateOfBirth: '1900-01-01' })).toBeNull();
  expect(errorsOf({ dateOfBirth: '1899-12-31' })).toEqual({ dateOfBirth: 'dateOfBirthRange' });
});

test.each([
  ['50', 'cm', true],
  ['250', 'cm', true],
  ['49.9', 'cm', false],
  ['250.1', 'cm', false],
  ['19.7', 'in', true],
  ['98.4', 'in', true],
  ['175', 'in', false],
  ['17', 'cm', false],
  ['tall', 'cm', false],
] as const)('a height of %s %s is accepted: %s', (heightText, heightUnit, accepted) => {
  expect(errorsOf({ heightText, heightUnit })).toEqual(accepted ? null : { height: 'heightRange' });
});

test('the height limits are written in the chosen unit and language', () => {
  expect(heightLimitTexts('cm', 'en')).toEqual({ min: '50', max: '250', unit: 'cm' });
  expect(heightLimitTexts('in', 'es')).toEqual({ min: '19,7', max: '98,4', unit: 'in' });
});

test('saved values go back to the fields in the language', () => {
  const values = checkDraft(complete).values!;
  expect(toDraft(values, 'en').heightText).toBe('70.5');
  expect(toDraft(values, 'es').heightText).toBe('70,5');
});
