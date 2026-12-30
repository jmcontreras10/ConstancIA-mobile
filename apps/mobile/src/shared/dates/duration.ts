import { parseWhole } from '@/shared/quantity/quantity';

/** A time as it is written, in two boxes. */
export type DurationDraft = { minutes: string; seconds: string };

/** The texts of a time. Empty for null. */
export function toDurationDraft(time: number | null): DurationDraft {
  const minutes = time === null ? 0 : Math.floor(time / 60);
  return {
    minutes: minutes > 0 ? String(minutes) : '',
    seconds: time === null ? '' : String(time % 60),
  };
}

/** The seconds written. Null if they are not valid, and 0 with both boxes empty. */
export function readDuration({ minutes, seconds }: DurationDraft): number | null {
  const m = minutes.trim() === '' ? 0 : parseWhole(minutes);
  const s = seconds.trim() === '' ? 0 : parseWhole(seconds);
  if (m === null || s === null) return null;
  // On their own, 90 seconds are fine. Next to minutes, they are probably a mistake.
  return m > 0 && s > 59 ? null : m * 60 + s;
}

/** A time to be read, such as 45 s, 30 min or 1 min 30 s. */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const parts = [minutes > 0 && `${minutes} min`, seconds % 60 > 0 && `${seconds % 60} s`];
  return parts.filter(Boolean).join(' ');
}
