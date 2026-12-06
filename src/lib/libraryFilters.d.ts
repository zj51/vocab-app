import type { Word } from "../types";

export function getLibraryLessons(vocabulary: Word[], unit: string): string[];
export function getLibraryGroups(vocabulary: Word[], unit: string, lesson: string): string[];
export function matchesLibraryLocation(word: Word, unit: string, lesson: string, group: string): boolean;
