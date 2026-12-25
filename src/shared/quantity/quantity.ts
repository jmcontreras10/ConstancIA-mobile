import type { Length, Quantity, Unit, Weight } from '@/shared/types/quantity';

/** How much one of each unit is in kg or cm. The only place with conversion factors. */
const inBaseUnit: Record<Unit, number> = { kg: 1, lb: 0.45359237, cm: 1, in: 2.54 };

/** For calculations and display only: what is saved keeps the unit it was entered in. */
export function convert(weight: Weight, unit: Weight['unit']): Weight;
export function convert(length: Length, unit: Length['unit']): Length;
export function convert(quantity: Quantity, unit: Unit) {
  if (quantity.unit === unit) return quantity;
  const value = (quantity.value * inBaseUnit[quantity.unit]) / inBaseUnit[unit];
  return { value, unit };
}

/** Reads a number typed with a point or a comma. Returns null if it is not one. */
export function parseNumber(text: string): number | null {
  const trimmed = text.trim();
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(trimmed)) return null;
  return Number(trimmed.replace(',', '.'));
}

/** Reads a number without decimals. A point is not accepted, so 10.000 is never read as 10. */
export function parseWhole(text: string): number | null {
  const trimmed = text.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : null;
}

/** Writes a whole number to be read, not edited, such as 10,000 or 10.000. */
export function formatWhole(value: number, language: string): string {
  return new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(value);
}

/** Writes a number the way the language does, such as 74.5 or 74,5. */
export function formatNumber(value: number, language: string, maxDecimals = 10): string {
  return new Intl.NumberFormat(language, {
    maximumFractionDigits: maxDecimals,
    useGrouping: false,
  }).format(value);
}

/** Writes how much something changed, with its sign, such as +0.3 or −0.3. */
export function formatChange(value: number, language: string, maxDecimals: number): string {
  const text = formatNumber(Math.abs(value), language, maxDecimals);
  if (text === '0') return text;
  return `${value > 0 ? '+' : '−'}${text}`;
}

export function formatQuantity(quantity: Quantity, language: string, maxDecimals?: number) {
  return `${formatNumber(quantity.value, language, maxDecimals)} ${quantity.unit}`;
}
