/** MediTime / TimeCraft mask: Mon=1<<0 … Sun=1<<6 */

export const WEEKDAY_BITS = [
  { bit: 1, label: 'Пн', short: 'Пн' },
  { bit: 2, label: 'Вт', short: 'Вт' },
  { bit: 4, label: 'Ср', short: 'Ср' },
  { bit: 8, label: 'Чт', short: 'Чт' },
  { bit: 16, label: 'Пт', short: 'Пт' },
  { bit: 32, label: 'Сб', short: 'Сб' },
  { bit: 64, label: 'Вс', short: 'Вс' },
] as const;

export const WEEKDAYS_MON_FRI = 31;

export function maskToDayKeys(mask: number | null | undefined): string[] {
  if (!mask) return [];
  return WEEKDAY_BITS.filter((d) => (mask & d.bit) === d.bit).map((d) => String(d.bit));
}

export function dayKeysToMask(keys: string[]): number {
  return keys.reduce((acc, key) => acc | Number(key), 0);
}

export function formatWeekdays(mask: number | null | undefined): string {
  if (!mask) return '—';
  if (mask === 127) return 'Все дни';
  if (mask === WEEKDAYS_MON_FRI) return 'Пн–Пт';
  return WEEKDAY_BITS.filter((d) => (mask & d.bit) === d.bit)
    .map((d) => d.short)
    .join(', ');
}
