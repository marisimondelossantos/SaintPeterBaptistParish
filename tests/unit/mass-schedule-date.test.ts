import { describe, expect, it } from "vitest";
import {
  addDaysPht,
  doesDateMatchMassSchedule,
  findMatchingScheduleForDateTime,
  nextDateForMassSchedule,
  phtDayOfWeek,
} from "@/lib/masses/schedule-date";
import { todayPhtDateString } from "@/lib/time-slots";

describe("Mass schedule date alignment (QA-001)", () => {
  const sundayMorning = { id: "sun-06", dayOfWeek: 0, specialDate: null, startTimePht: "06:00:00" };
  const sundayFiesta = { id: "sun-08", dayOfWeek: 0, specialDate: null, startTimePht: "08:00:00" };
  const saturdayVigil = { id: "sat-18", dayOfWeek: 6, specialDate: null, startTimePht: "18:00:00" };
  const wednesdayMass = { id: "wed-07", dayOfWeek: 3, specialDate: null, startTimePht: "07:00:00" };
  const christmasMass = {
    id: "xmas-09",
    dayOfWeek: null,
    specialDate: "2026-12-25",
    startTimePht: "09:00:00",
  };
  const allSchedules = [sundayMorning, sundayFiesta, saturdayVigil, wednesdayMass, christmasMass];

  it("computes PHT weekday independently of host timezone", () => {
    expect(phtDayOfWeek("2026-12-19")).toBe(6); // Saturday
    expect(phtDayOfWeek("2026-12-20")).toBe(0); // Sunday
    expect(phtDayOfWeek("2026-12-23")).toBe(3); // Wednesday
    expect(phtDayOfWeek("2026-02-30")).toBeNull();
  });

  it("handles PHT date rollover across midnight UTC", () => {
    // 2026-12-19T16:30:00Z is 2026-12-20 00:30 PHT (Sunday)
    const phtToday = todayPhtDateString(new Date("2026-12-19T16:30:00Z"));
    expect(phtToday).toBe("2026-12-20");
    expect(nextDateForMassSchedule(sundayMorning, phtToday)).toBe("2026-12-20");
  });

  it("selects upcoming Sunday from Saturday, Sunday, and Monday", () => {
    expect(nextDateForMassSchedule(sundayMorning, "2026-12-19")).toBe("2026-12-20");
    expect(nextDateForMassSchedule(sundayMorning, "2026-12-20")).toBe("2026-12-20");
    expect(nextDateForMassSchedule(sundayMorning, "2026-12-21")).toBe("2026-12-27");
  });

  it("handles Saturday, weekday, and special-date schedules", () => {
    expect(nextDateForMassSchedule(saturdayVigil, "2026-12-19")).toBe("2026-12-19");
    expect(nextDateForMassSchedule(wednesdayMass, "2026-12-19")).toBe("2026-12-23");
    expect(nextDateForMassSchedule(christmasMass, "2026-12-19")).toBe("2026-12-25");
  });

  it("handles month-end, year-end, and leap-year boundaries", () => {
    expect(addDaysPht("2026-12-31", 3)).toBe("2027-01-03");
    expect(nextDateForMassSchedule(sundayMorning, "2026-12-31")).toBe("2027-01-03");
    expect(nextDateForMassSchedule(sundayMorning, "2028-02-28")).toBe("2028-03-05");
    expect(addDaysPht("2026-02-30", 1)).toBeNull();
  });

  it("rejects mismatched dates and matches schedules by date + time", () => {
    expect(doesDateMatchMassSchedule("2026-12-19", sundayMorning)).toBe(false);
    expect(doesDateMatchMassSchedule("2026-12-20", sundayMorning)).toBe(true);
    expect(doesDateMatchMassSchedule("2026-12-24", christmasMass)).toBe(false);
    expect(doesDateMatchMassSchedule("2026-12-25", christmasMass)).toBe(true);

    expect(findMatchingScheduleForDateTime(allSchedules, "2026-12-20", "08:00")?.id).toBe(
      "sun-08"
    );
    expect(findMatchingScheduleForDateTime(allSchedules, "2026-12-19", "08:00")).toBeNull();
    expect(findMatchingScheduleForDateTime(allSchedules, "2026-12-19", "18:00")?.id).toBe(
      "sat-18"
    );
  });
});
