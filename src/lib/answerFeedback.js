export const ANSWER_FEEDBACK_DEFAULT = {
  correctSeconds: 1,
  wrongSeconds: 2,
  correctEnterCount: 1,
};

export function parseAnswerFeedback(value) {
  if (!value || typeof value !== "object") return { ...ANSWER_FEEDBACK_DEFAULT };
  const seconds = (value, fallback) =>
    typeof value === "number" && Number.isFinite(value) ? Math.min(10, Math.max(1, Math.round(value))) : fallback;

  return {
    correctSeconds: seconds(value.correctSeconds, ANSWER_FEEDBACK_DEFAULT.correctSeconds),
    wrongSeconds: seconds(value.wrongSeconds, ANSWER_FEEDBACK_DEFAULT.wrongSeconds),
    correctEnterCount: value.correctEnterCount === 2 ? 2 : 1,
  };
}

export function countFeedbackEnter(pressed, required) {
  const count = pressed + 1;
  return { count, shouldAdvance: count >= required };
}
