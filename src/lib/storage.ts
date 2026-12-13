import type { Prefs, Session } from "../types";

const KEYS = {
  session: "ac.session",
  opened: "ac.opened",
  redeemed: "ac.redeemed",
  prefs: "ac.prefs",
  solved: "ac.quiz",
} as const;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* almacenamiento lleno o bloqueado: se ignora */
  }
}

export function loadSession(): Session | null {
  const value = read<Session | null>(KEYS.session, null);
  if (!value || typeof value.keyB64 !== "string" || !value.user) return null;
  return value;
}

export function saveSession(session: Session): void {
  write(KEYS.session, session);
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEYS.session);
  } catch {
    /* ignore */
  }
}

export function getOpened(): number[] {
  const list = read<unknown>(KEYS.opened, []);
  return Array.isArray(list) ? list.filter((n) => typeof n === "number") : [];
}

export function markOpened(day: number): number[] {
  const list = getOpened();
  if (!list.includes(day)) {
    list.push(day);
    write(KEYS.opened, list.sort((a, b) => a - b));
  }
  return list;
}

export function getRedeemed(): Record<string, number> {
  const value = read<Record<string, number>>(KEYS.redeemed, {});
  return value && typeof value === "object" ? value : {};
}

export function redeem(day: number): Record<string, number> {
  const value = getRedeemed();
  value[String(day)] = Date.now();
  write(KEYS.redeemed, value);
  return value;
}

export function getPrefs(): Prefs {
  const value = read<Partial<Prefs>>(KEYS.prefs, {});
  return {
    effects: value.effects !== false,
    music: value.music !== false,
  };
}

export function savePrefs(prefs: Prefs): void {
  write(KEYS.prefs, prefs);
}

export function getSolvedQuizzes(): Record<string, number> {
  const value = read<Record<string, number>>(KEYS.solved, {});
  return value && typeof value === "object" ? value : {};
}

export function solveQuiz(day: number): Record<string, number> {
  const value = getSolvedQuizzes();
  value[String(day)] = Date.now();
  write(KEYS.solved, value);
  return value;
}

export function formatDateEs(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
  });
}
