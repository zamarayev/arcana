import { describe, expect, it } from 'vitest';
import { computeSolarCycle, isLeapYear, resolveBirthdayInYear } from './solar';

describe('Solar calendar domain rules', () => {
  it('identifies leap years accurately', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
  });

  it('handles Feb 29 birthdays in non-leap years with march-1 and feb-28 policies', () => {
    const march1 = resolveBirthdayInYear(2, 29, 2025, 'march-1');
    expect(march1.toISOString().slice(0, 10)).toBe('2025-03-01');

    const feb28 = resolveBirthdayInYear(2, 29, 2025, 'feb-28');
    expect(feb28.toISOString().slice(0, 10)).toBe('2025-02-28');

    const leapActual = resolveBirthdayInYear(2, 29, 2024, 'march-1');
    expect(leapActual.toISOString().slice(0, 10)).toBe('2024-02-29');
  });

  it('computes 12 contiguous personal months from birthday to next birthday', () => {
    const cycle = computeSolarCycle(5, 15, new Date(Date.UTC(2026, 6, 1)));
    expect(cycle.cycleStart).toBe('2026-05-15');
    expect(cycle.cycleEnd).toBe('2027-05-14');
    expect(cycle.months).toHaveLength(12);
    expect(cycle.months[0].startDate).toBe('2026-05-15');
    expect(cycle.months[0].endDate).toBe('2026-06-14');
    expect(cycle.months[11].startDate).toBe('2027-04-15');
    expect(cycle.months[11].endDate).toBe('2027-05-14');
  });

  it('handles Feb 29 cycle crossing from leap year 2024 to non-leap year 2025', () => {
    const cycle = computeSolarCycle(2, 29, new Date(Date.UTC(2024, 5, 10)), 'march-1');
    expect(cycle.cycleStart).toBe('2024-02-29');
    expect(cycle.cycleEnd).toBe('2025-02-28');
    expect(cycle.months[0].startDate).toBe('2024-02-29');
    expect(cycle.months[11].endDate).toBe('2025-02-28');
  });

  it('selects previous year cycle when reference date is before this year birthday', () => {
    const cycle = computeSolarCycle(10, 20, new Date(Date.UTC(2026, 1, 10)));
    expect(cycle.cycleStart).toBe('2025-10-20');
    expect(cycle.cycleEnd).toBe('2026-10-19');
  });
});
