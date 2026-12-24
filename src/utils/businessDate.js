import { formatEthiopianDateDisplay, gregorianToEthiopianString, parseEthiopianDateISO } from './ethiopianDate.js';

// The shop works on Ethiopian time (UTC+3, no daylight saving), whatever the
// clock of the phone or computer says. Days are 'YYYY-MM-DD' strings.
const ETHIOPIA_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Gregorian day in Ethiopia, optionally some days before today. */
export function businessDay(daysAgo = 0, now = Date.now()) {
  return new Date(now + ETHIOPIA_OFFSET_MS - daysAgo * DAY_MS).toISOString().slice(0, 10);
}

/** Ethiopian calendar day (YYYY-MM-DD) in Ethiopia, optionally some days before today. */
export function ethiopianBusinessDay(daysAgo = 0, now = Date.now()) {
  return gregorianToEthiopianString(`${businessDay(daysAgo, now)}T00:00:00`);
}

/** Readable form of an Ethiopian calendar day, for example "15 Tahsas 2019". */
export function ethiopianDayLabel(ethiopianDay) {
  const parsed = parseEthiopianDateISO(ethiopianDay);
  return parsed ? formatEthiopianDateDisplay(parsed.year, parsed.month, parsed.day) : '';
}
