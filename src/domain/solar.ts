import type { Feb29Policy, Locale, SolarCycle, SolarMonthPeriod } from './types';

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function toIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addUtcDays(date: Date, days: number): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days));
}

/**
 * Resolves the cycle start date for a given calendar year.
 * Handles February 29 birthdays explicitly via `feb29Policy`:
 * - 'march-1' (default): in non-leap years, personal year begins March 1.
 * - 'feb-28': in non-leap years, personal year begins February 28.
 */
export function resolveBirthdayInYear(
  birthMonth: number,
  birthDay: number,
  year: number,
  feb29Policy: Feb29Policy = 'march-1'
): Date {
  if (birthMonth === 2 && birthDay === 29 && !isLeapYear(year)) {
    if (feb29Policy === 'feb-28') {
      return new Date(Date.UTC(year, 1, 28));
    }
    return new Date(Date.UTC(year, 2, 1));
  }
  const maxDay = daysInMonth(year, birthMonth);
  const clampedDay = Math.min(birthDay, maxDay);
  return new Date(Date.UTC(year, birthMonth - 1, clampedDay));
}

function resolvePersonalMonthBoundary(
  cycleStartYear: number,
  birthMonth: number,
  birthDay: number,
  monthOffset: number,
  feb29Policy: Feb29Policy
): Date {
  if (monthOffset === 0) {
    return resolveBirthdayInYear(birthMonth, birthDay, cycleStartYear, feb29Policy);
  }
  if (monthOffset === 12) {
    return resolveBirthdayInYear(birthMonth, birthDay, cycleStartYear + 1, feb29Policy);
  }

  const totalMonths = birthMonth - 1 + monthOffset;
  const targetYear = cycleStartYear + Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  const maxDay = daysInMonth(targetYear, targetMonth);
  const clampedDay = Math.min(birthDay, maxDay);
  return new Date(Date.UTC(targetYear, targetMonth - 1, clampedDay));
}

/**
 * Computes the active ARCANA 13-card Solar personal year cycle (from birthday to day before next birthday)
 * and its 12 personal months. Months are anchored to the birthday rather than Jan–Dec.
 */
export function computeSolarCycle(
  birthMonth: number,
  birthDay: number,
  referenceDate: Date = new Date(),
  feb29Policy: Feb29Policy = 'march-1'
): SolarCycle {
  const refUtc = new Date(
    Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate())
  );
  const refYear = refUtc.getUTCFullYear();
  const thisYearBirthday = resolveBirthdayInYear(birthMonth, birthDay, refYear, feb29Policy);

  const cycleStartYear = refUtc >= thisYearBirthday ? refYear : refYear - 1;
  const cycleStart = resolveBirthdayInYear(birthMonth, birthDay, cycleStartYear, feb29Policy);
  const nextCycleStart = resolveBirthdayInYear(birthMonth, birthDay, cycleStartYear + 1, feb29Policy);
  const cycleEnd = addUtcDays(nextCycleStart, -1);

  const months: SolarMonthPeriod[] = [];
  for (let i = 0; i < 12; i += 1) {
    const start = resolvePersonalMonthBoundary(cycleStartYear, birthMonth, birthDay, i, feb29Policy);
    const nextStart = resolvePersonalMonthBoundary(
      cycleStartYear,
      birthMonth,
      birthDay,
      i + 1,
      feb29Policy
    );
    const end = addUtcDays(nextStart, -1);
    months.push({
      monthIndex: i + 1,
      startDate: toIsoDate(start),
      endDate: toIsoDate(end),
      positionKey: `solar_month_${i + 1}`,
    });
  }

  return {
    methodVersion: 'arcana-solar-1.0',
    birthMonth,
    birthDay,
    feb29Policy,
    cycleStart: toIsoDate(cycleStart),
    cycleEnd: toIsoDate(cycleEnd),
    months,
  };
}

export function formatIsoDateShort(isoDate: string, locale: Locale): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const intlLoc = locale === 'uk' ? 'uk-UA' : locale === 'en' ? 'en-US' : 'ru-RU';
  return new Intl.DateTimeFormat(intlLoc, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(dt);
}
