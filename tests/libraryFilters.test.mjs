import assert from "node:assert/strict";
import test from "node:test";
import { getLibraryGroups, getLibraryLessons, matchesLibraryLocation } from "../src/lib/libraryFilters.js";

const vocabulary = [
  { en: "one", cn: "一", unit: "Unit 1", lesson: "Lesson 1", group: "Basics" },
  { en: "two", cn: "二", unit: "Unit 1", lesson: "Lesson 1", group: "Numbers" },
  { en: "three", cn: "三", unit: "Unit 1", lesson: "Lesson 2", group: "Basics" },
  { en: "four", cn: "四", unit: "Unit 2", lesson: "Lesson 1", group: "Basics" },
];

test("lists lessons within the selected unit and groups within the selected unit and lesson", () => {
  assert.deepEqual(getLibraryLessons(vocabulary, "Unit 1"), ["Lesson 1", "Lesson 2"]);
  assert.deepEqual(getLibraryGroups(vocabulary, "Unit 1", "Lesson 1"), ["Basics", "Numbers"]);
  assert.deepEqual(getLibraryGroups(vocabulary, "Unit 1", "Lesson 2"), ["Basics"]);
});

test("matches vocabulary using all selected location filters", () => {
  assert.equal(matchesLibraryLocation(vocabulary[0], "Unit 1", "Lesson 1", "Basics"), true);
  assert.equal(matchesLibraryLocation(vocabulary[1], "Unit 1", "Lesson 1", "Basics"), false);
  assert.equal(matchesLibraryLocation(vocabulary[2], "Unit 1", "Lesson 1", "ALL"), false);
  assert.equal(matchesLibraryLocation(vocabulary[3], "ALL", "Lesson 1", "Basics"), true);
});
