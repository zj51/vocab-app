import type { Filters, SessionKind, Word } from "../types";

export type ResumeTab = "practice" | "stats" | "library" | "data";

export interface ResumeState {
  filters: Filters;
  tab: ResumeTab;
  kind: SessionKind;
  index: number;
  words: string[];
  currentWord: string | null;
}

export function loadResumeState(user: string): ResumeState | null;
export function saveResumeState(user: string, state: ResumeState): void;
export function removeResumeState(user: string): void;
export function restoreResumeSession(
  vocabulary: Word[],
  state: ResumeState
): { list: Word[]; index: number; kind: SessionKind };
