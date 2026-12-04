import assert from "node:assert/strict";
import test from "node:test";
import { ANSWER_FEEDBACK_DEFAULT, countFeedbackEnter, parseAnswerFeedback } from "../src/lib/answerFeedback.js";

test("uses compatible defaults for missing answer feedback settings", () => {
  assert.deepEqual(parseAnswerFeedback(null), ANSWER_FEEDBACK_DEFAULT);
});

test("normalizes persisted durations and Enter count", () => {
  assert.deepEqual(parseAnswerFeedback({ correctSeconds: 0, wrongSeconds: 40, correctEnterCount: 2 }), {
    correctSeconds: 1,
    wrongSeconds: 10,
    correctEnterCount: 2,
  });
});

test("requires the configured number of Enter presses before advancing", () => {
  assert.deepEqual(countFeedbackEnter(0, 1), { count: 1, shouldAdvance: true });
  assert.deepEqual(countFeedbackEnter(0, 2), { count: 1, shouldAdvance: false });
  assert.deepEqual(countFeedbackEnter(1, 2), { count: 2, shouldAdvance: true });
});
