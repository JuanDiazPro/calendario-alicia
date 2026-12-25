export interface MediaRef {
  id: string;
  name: string;
  mime: string;
  size?: number;
}

export interface PhotoDay {
  kind: "photo";
  title: string;
  subtitle?: string;
  text?: string;
  signature?: string;
  media: MediaRef;
}

export interface VideoDay {
  kind: "video";
  title: string;
  subtitle?: string;
  text?: string;
  signature?: string;
  media: MediaRef;
}

export interface AudioDay {
  kind: "audio";
  title: string;
  subtitle?: string;
  text?: string;
  signature?: string;
  media: MediaRef;
}

export interface LetterDay {
  kind: "letter";
  title: string;
  subtitle?: string;
  text: string;
  signature?: string;
  pdf?: MediaRef;
}

export interface SpotifyDay {
  kind: "spotify";
  title: string;
  subtitle?: string;
  url: string;
  cover?: MediaRef;
  note?: string;
}

export interface CouponDay {
  kind: "coupon";
  title: string;
  description: string;
  emoji?: string;
  note?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
}

export interface QuizPrize {
  title: string;
  description: string;
  emoji?: string;
  note?: string;
}

export interface QuizDay {
  kind: "quiz";
  title: string;
  subtitle?: string;
  intro?: string;
  questions: QuizQuestion[];
  prize: QuizPrize;
}

export interface ScratchDay {
  kind: "scratch";
  title: string;
  subtitle?: string;
  intro?: string;
  prize: QuizPrize;
}

export interface FinaleDay {
  kind: "finale";
  title: string;
  photo: MediaRef;
  text: string;
  signature?: string;
}

export type DayContent =
  | PhotoDay
  | VideoDay
  | AudioDay
  | LetterDay
  | SpotifyDay
  | CouponDay
  | QuizDay
  | ScratchDay
  | FinaleDay;

export interface CalendarConfig {
  year: number;
  startDay: number;
  endDay: number;
  recipient: string;
  days: Record<string, DayContent>;
}

export interface Session {
  user: string;
  keyB64: string;
  since: number;
}

export interface Prefs {
  effects: boolean;
  music: boolean;
}
