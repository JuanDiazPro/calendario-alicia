const MONTHS_ES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

/** Medianoche local del día indicado (mes de diciembre). */
export function dayStart(year: number, day: number): Date {
  return new Date(year, 11, day, 0, 0, 0, 0);
}

export function isUnlocked(day: number, year: number, now: Date): boolean {
  return now.getTime() >= dayStart(year, day).getTime();
}

export function msUntilUnlock(day: number, year: number, now: Date): number {
  return Math.max(0, dayStart(year, day).getTime() - now.getTime());
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return "ahora";
  const minutes = Math.floor(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  const restMinutes = minutes % 60;
  if (days > 0) {
    return restHours > 0 ? `${days} d ${restHours} h` : `${days} d`;
  }
  if (hours > 0) {
    return restMinutes > 0 ? `${hours} h ${restMinutes} min` : `${hours} h`;
  }
  if (minutes > 0) return `${minutes} min`;
  return "menos de 1 min";
}

export function unlockLabel(day: number): string {
  return `Se abre el ${day} de diciembre a las 00:00`;
}

export function isSameDate(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isToday(day: number, year: number, now: Date): boolean {
  return isSameDate(dayStart(year, day), now);
}

export function buildDays(startDay: number, endDay: number): number[] {
  const days: number[] = [];
  for (let day = startDay; day <= endDay; day++) days.push(day);
  return days;
}

export function monthName(month: number): string {
  return MONTHS_ES[month] ?? "";
}

/**
 * Momento actual. En desarrollo permite simular fecha con ?date=2026-12-20T12:00
 * y desbloquear todo con ?preview=1. En producción no existe.
 */
export function currentNow(): Date {
  if (import.meta.env.DEV && typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const custom = params.get("date");
    if (custom) {
      const parsed = new Date(custom);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
  }
  return new Date();
}

export function isDevPreview(): boolean {
  if (!import.meta.env.DEV || typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).has("preview");
}
