export interface Word {
  en: string;
  cn: string;
  unit: string;
  lesson: string;
  group: string;
}

export interface Stat {
  currentFail: number;
  totalFail: number;
  correctStreak: number;
  box?: number;
  due?: number;
  lapse?: number;
}

export interface DayLog {
  n: number;
  ok: number;
}

export interface Opts {
  autoSpeak: boolean;
  rc: boolean;
  rw: boolean;
  autoNext: boolean;
  goal: number;
}

export interface AnswerFeedbackSettings {
  correctSeconds: number;
  wrongSeconds: number;
  correctEnterCount: 1 | 2;
}

export interface UserData {
  vocab: Word[];
  wrong: string[];
  stats: Record<string, Stat>;
  prog: Record<string, number>;
  log: Record<string, DayLog>;
  stars: string[];
  opt: Opts;
}

export type Mode = "EN_CN" | "CN_EN" | "CHOICE" | "DICT" | "CARD";
export type Order = "seq" | "rand" | "smart";
export type SessionKind = "normal" | "today" | "quiz" | "chal" | "top";

export interface Filters {
  mode: Mode;
  order: Order;
  wrongOnly: boolean;
  starOnly: boolean;
  unit: string;
  lesson: string;
  group: string;
}

export interface Chal {
  end: number;
  score: number;
  n: number;
  ok: number;
  maxc: number;
}

export interface QState {
  answered: boolean;
  failed: boolean;
  usedHint: boolean;
  hintN: number;
  addedWrong: boolean;
  revealed: boolean;
  fb: { text: string; kind: "ok" | "bad" | "info" } | null;
  choices: string[];
  correct: number;
  picked: number;
  shake: number;
}

export type Report =
  | { type: "quiz"; good: number; n: number; bad: Word[] }
  | { type: "chal"; score: number; n: number; ok: number; maxc: number; best: number; isNew: boolean };
