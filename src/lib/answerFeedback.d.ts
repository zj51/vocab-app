import type { AnswerFeedbackSettings } from "../types";

export const ANSWER_FEEDBACK_DEFAULT: AnswerFeedbackSettings;

export function parseAnswerFeedback(value: unknown): AnswerFeedbackSettings;

export function countFeedbackEnter(pressed: number, required: 1 | 2): {
  count: number;
  shouldAdvance: boolean;
};
