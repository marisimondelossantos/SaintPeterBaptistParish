import { isValidCalendarDate, todayPhtDateString } from "@/lib/time-slots";

export interface MassScheduleDateRule {
  dayOfWeek: number | null;
  specialDate: string | null;
}

/** Returns day of week (0 = Sunday .. 6 = Saturday) for a valid YYYY-MM-DD date in Asia/Manila (PHT). */
export function phtDayOfWeek(isoDate: string): number | null {
  if (!isValidCalendarDate(isoDate)) return null;
  const parsed = new Date(`${isoDate.trim()}T12:00:00+08:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.getUTCDay();
}

/** Adds whole calendar days to a valid YYYY-MM-DD date without host-timezone drift. */
export function addDaysPht(isoDate: string, days: number): string | null {
  if (!isValidCalendarDate(isoDate) || !Number.isInteger(days)) return null;
  const [y, m, d] = isoDate.trim().split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + days));
  const year = String(next.getUTCFullYear()).padStart(4, "0");
  const month = String(next.getUTCMonth() + 1).padStart(2, "0");
  const day = String(next.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Returns the nearest upcoming PHT calendar date matching the schedule (same day if already matching). */
export function nextDateForMassSchedule(
  schedule: MassScheduleDateRule,
  fromDatePht: string = todayPhtDateString()
): string {
  if (schedule.specialDate && isValidCalendarDate(schedule.specialDate)) {
    return schedule.specialDate;
  }
  if (schedule.dayOfWeek !== null && schedule.dayOfWeek >= 0 && schedule.dayOfWeek <= 6) {
    const currentDow = phtDayOfWeek(fromDatePht);
    if (currentDow === null) return fromDatePht;
    const delta = (schedule.dayOfWeek - currentDow + 7) % 7;
    return addDaysPht(fromDatePht, delta) ?? fromDatePht;
  }
  return fromDatePht;
}

/** Returns true when a YYYY-MM-DD date in PHT is compatible with the schedule's day/special-date rule. */
export function doesDateMatchMassSchedule(
  isoDate: string,
  schedule: MassScheduleDateRule
): boolean {
  if (!isValidCalendarDate(isoDate)) return false;
  if (schedule.specialDate) {
    return isoDate.trim() === schedule.specialDate;
  }
  if (schedule.dayOfWeek !== null) {
    return phtDayOfWeek(isoDate) === schedule.dayOfWeek;
  }
  return true;
}

/** Finds the first schedule matching both the PHT calendar date and HH:mm start time. */
export function findMatchingScheduleForDateTime<
  T extends MassScheduleDateRule & { startTimePht: string },
>(schedules: readonly T[], isoDate: string, timeHhMm: string): T | null {
  const normalized = timeHhMm.trim().slice(0, 5);
  return (
    schedules.find(
      (s) => doesDateMatchMassSchedule(isoDate, s) && s.startTimePht.slice(0, 5) === normalized
    ) ?? null
  );
}
