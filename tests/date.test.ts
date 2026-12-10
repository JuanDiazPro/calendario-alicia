import { describe, expect, it } from "vitest";
import {
  buildDays,
  dayStart,
  formatCountdown,
  isToday,
  isUnlocked,
  msUntilUnlock,
  unlockLabel,
} from "../src/lib/date";

const YEAR = 2026;
const at = (day: number, hours = 0, minutes = 0) =>
  new Date(YEAR, 11, day, hours, minutes, 0, 0);

describe("desbloqueo por fecha", () => {
  it("el día 9 se abre exactamente a medianoche", () => {
    expect(isUnlocked(9, YEAR, at(8, 23, 59))).toBe(false);
    expect(isUnlocked(9, YEAR, at(9, 0, 0))).toBe(true);
    expect(isUnlocked(9, YEAR, at(9, 0, 1))).toBe(true);
  });

  it("el día 20 sigue bloqueado el 19 a las 23:59", () => {
    expect(isUnlocked(20, YEAR, at(19, 23, 59))).toBe(false);
    expect(isUnlocked(20, YEAR, at(20, 0, 0))).toBe(true);
  });

  it("los días pasados siguen abiertos", () => {
    expect(isUnlocked(9, YEAR, at(25, 12))).toBe(true);
  });

  it("el día 25 no está abierto el 24", () => {
    expect(isUnlocked(25, YEAR, at(24, 23, 59))).toBe(false);
    expect(isUnlocked(25, YEAR, at(25, 0, 0))).toBe(true);
  });

  it("reinicia en años distintos", () => {
    expect(isUnlocked(9, 2027, at(9, 12))).toBe(false);
  });

  it("calcula la cuenta atrás restante", () => {
    expect(msUntilUnlock(20, YEAR, at(20, 0, 0))).toBe(0);
    expect(msUntilUnlock(20, YEAR, at(19, 22, 30))).toBe(90 * 60 * 1000);
  });

  it("dayStart cae en medianoche local", () => {
    const date = dayStart(YEAR, 15);
    expect(date.getHours()).toBe(0);
    expect(date.getMinutes()).toBe(0);
    expect(date.getDate()).toBe(15);
    expect(date.getMonth()).toBe(11);
  });

  it("detecta el día de hoy", () => {
    expect(isToday(15, YEAR, at(15, 18))).toBe(true);
    expect(isToday(15, YEAR, at(16, 0, 1))).toBe(false);
  });

  it("genera los 17 días del calendario", () => {
    const days = buildDays(9, 25);
    expect(days).toHaveLength(17);
    expect(days[0]).toBe(9);
    expect(days[days.length - 1]).toBe(25);
  });
});

describe("textos de estado", () => {
  it("formatea cuentas atrás", () => {
    expect(formatCountdown(0)).toBe("ahora");
    expect(formatCountdown(45_000)).toBe("menos de 1 min");
    expect(formatCountdown(5 * 60_000)).toBe("5 min");
    expect(formatCountdown((2 * 60 + 15) * 60_000)).toBe("2 h 15 min");
    expect(formatCountdown(2 * 60 * 60_000)).toBe("2 h");
    expect(formatCountdown(((3 * 24 + 4) * 60 + 30) * 60_000)).toBe("3 d 4 h");
    expect(formatCountdown(3 * 24 * 60 * 60_000)).toBe("3 d");
  });

  it("describe cuándo se abre un día", () => {
    expect(unlockLabel(21)).toContain("21 de diciembre");
    expect(unlockLabel(21)).toContain("00:00");
  });
});
