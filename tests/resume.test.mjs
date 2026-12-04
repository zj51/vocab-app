import assert from "node:assert/strict";
import test from "node:test";
import { loadResumeState, removeResumeState, restoreResumeSession, saveResumeState } from "../src/lib/resume.js";

const filters = {
  mode: "CHOICE",
  order: "rand",
  wrongOnly: false,
  starOnly: true,
  unit: "Unit 2",
  lesson: "ALL",
  group: "ALL",
};

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}

test("stores the practice location separately for each user", () => {
  globalThis.localStorage = memoryStorage();
  const firstUser = {
    filters,
    tab: "practice",
    kind: "normal",
    index: 1,
    words: ["apple", "banana"],
    currentWord: "banana",
  };
  const secondUser = { ...firstUser, tab: "stats", currentWord: "apple" };

  saveResumeState("Alice", firstUser);
  saveResumeState("Bob", secondUser);

  assert.deepEqual(loadResumeState("Alice"), firstUser);
  assert.deepEqual(loadResumeState("Bob"), secondUser);

  removeResumeState("Alice");
  assert.equal(loadResumeState("Alice"), null);
  assert.deepEqual(loadResumeState("Bob"), secondUser);
});

test("restores the saved question and skips words removed from the vocabulary", () => {
  const state = {
    filters,
    tab: "practice",
    kind: "quiz",
    index: 2,
    words: ["apple", "removed", "banana"],
    currentWord: "banana",
  };
  const vocabulary = [
    { en: "apple", cn: "苹果", unit: "Unit 1", lesson: "", group: "" },
    { en: "banana", cn: "香蕉", unit: "Unit 1", lesson: "", group: "" },
  ];

  assert.deepEqual(restoreResumeSession(vocabulary, state), {
    list: [vocabulary[0], vocabulary[1]],
    index: 1,
    kind: "quiz",
  });
});
