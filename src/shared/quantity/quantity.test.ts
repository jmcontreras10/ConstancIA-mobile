import { lengthSchema, type Weight, weightSchema } from '@/shared/types/quantity';

import { convert, formatNumber, formatQuantity, parseNumber, formatChange } from './quantity';

describe('convert', () => {
  test('uses the exact factors of the spec', () => {
    expect(convert({ value: 1, unit: 'lb' }, 'kg').value).toBeCloseTo(0.45359237, 10);
    expect(convert({ value: 1, unit: 'in' }, 'cm').value).toBeCloseTo(2.54, 10);
  });

  test('33 in is 83.8 cm', () => {
    expect(formatQuantity(convert({ value: 33, unit: 'in' }, 'cm'), 'en', 1)).toBe('83.8 cm');
  });

  test('74 kg and 165 lb average 74.4 kg', () => {
    const weights: Weight[] = [
      { value: 74, unit: 'kg' },
      { value: 165, unit: 'lb' },
    ];
    const total = weights.reduce((sum, weight) => sum + convert(weight, 'kg').value, 0);
    expect(formatNumber(total / weights.length, 'en', 1)).toBe('74.4');
  });

  test('120 lb is less than 55 kg', () => {
    expect(convert({ value: 120, unit: 'lb' }, 'kg').value).toBeLessThan(55);
  });

  test('leaves the original as it was, and the same unit untouched', () => {
    const height = { value: 70.1, unit: 'in' as const };
    expect(convert(height, 'cm')).not.toBe(height);
    expect(height).toEqual({ value: 70.1, unit: 'in' });
    expect(convert(height, 'in')).toEqual({ value: 70.1, unit: 'in' });
  });
});

describe('parseNumber', () => {
  test.each([
    ['74.5', 74.5],
    ['74,5', 74.5],
    [' 74 ', 74],
    ['74.', 74],
    [',5', 0.5],
  ])('reads "%s"', (text, value) => expect(parseNumber(text)).toBe(value));

  test.each(['', ' ', '.', '-74', '7 4', '1.234,5', '1e3', 'abc'])('rejects "%s"', (text) =>
    expect(parseNumber(text)).toBeNull(),
  );
});

test('numbers follow the language, and show every decimal saved', () => {
  expect(formatNumber(74.5, 'en')).toBe('74.5');
  expect(formatNumber(74.5, 'es')).toBe('74,5');
  expect(formatNumber(1234.25, 'en')).toBe('1234.25');
  expect(formatQuantity({ value: 165, unit: 'lb' }, 'en')).toBe('165 lb');
});

test('a quantity only accepts its own units and values above zero', () => {
  expect(weightSchema.safeParse({ value: 165, unit: 'lb' }).success).toBe(true);
  expect(weightSchema.safeParse({ value: 165, unit: 'in' }).success).toBe(false);
  expect(lengthSchema.safeParse({ value: 0, unit: 'cm' }).success).toBe(false);
  expect(lengthSchema.safeParse({ value: -3, unit: 'cm' }).success).toBe(false);
});

test('a change is written with its sign, unless it rounds to zero', () => {
  expect(formatChange(0.34, 'en', 1)).toBe('+0.3');
  expect(formatChange(-0.34, 'es', 1)).toBe('−0,3');
  expect(formatChange(-0.04, 'en', 1)).toBe('0');
});
