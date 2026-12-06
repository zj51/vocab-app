import assert from "node:assert/strict";
import test from "node:test";
import { reorderWords } from "../src/lib/reorder.js";

test("moves a word earlier or later in the stored vocabulary order", () => {
  const words = ["first", "second", "third"];
  assert.deepEqual(reorderWords(words, 1, 0), ["second", "first", "third"]);
  assert.deepEqual(reorderWords(words, 1, 2), ["first", "third", "second"]);
  assert.deepEqual(words, ["first", "second", "third"]);
});

test("leaves the vocabulary unchanged for invalid or identical positions", () => {
  const words = ["first", "second"];
  assert.equal(reorderWords(words, -1, 0), words);
  assert.equal(reorderWords(words, 0, 2), words);
  assert.equal(reorderWords(words, 1, 1), words);
});
