const MODES = ["EN_CN", "CN_EN", "CHOICE", "DICT", "CARD"];
const ORDERS = ["seq", "rand", "smart"];
const KINDS = ["normal", "today", "quiz", "chal", "top"];
const TABS = ["practice", "stats", "library", "data"];

function isResumeState(value) {
  if (!value || typeof value !== "object") return false;
  const { filters, tab, kind, index, words, currentWord } = value;
  return (
    !!filters &&
    MODES.includes(filters.mode) &&
    ORDERS.includes(filters.order) &&
    typeof filters.wrongOnly === "boolean" &&
    typeof filters.starOnly === "boolean" &&
    typeof filters.unit === "string" &&
    typeof filters.lesson === "string" &&
    typeof filters.group === "string" &&
    TABS.includes(tab) &&
    KINDS.includes(kind) &&
    Number.isInteger(index) &&
    index >= 0 &&
    Array.isArray(words) &&
    words.every((word) => typeof word === "string") &&
    (typeof currentWord === "string" || currentWord === null)
  );
}

const resumeKey = (user) => `zsb_resume_${encodeURIComponent(user)}`;
const wordKey = (word) => (word || "").replace(/[:：]/g, "").trim().toLowerCase();

export function loadResumeState(user) {
  try {
    const raw = localStorage.getItem(resumeKey(user));
    if (!raw) return null;
    const state = JSON.parse(raw);
    return isResumeState(state) ? state : null;
  } catch {
    return null;
  }
}

export function saveResumeState(user, state) {
  try {
    localStorage.setItem(resumeKey(user), JSON.stringify(state));
  } catch {
    // Keep the current session usable when browser storage is unavailable.
  }
}

export function removeResumeState(user) {
  localStorage.removeItem(resumeKey(user));
}

export function restoreResumeSession(vocabulary, state) {
  const byWord = new Map();
  vocabulary.forEach((word) => {
    const key = wordKey(word.en);
    if (!byWord.has(key)) byWord.set(key, word);
  });
  const list = state.words.flatMap((key) => {
    const word = byWord.get(key);
    return word ? [word] : [];
  });
  const currentKey = state.currentWord;
  const index =
    list.length === 0
      ? 0
      : currentKey && list[state.index] && wordKey(list[state.index].en) === currentKey
        ? state.index
        : Math.max(0, currentKey ? list.findIndex((word) => wordKey(word.en) === currentKey) : state.index);
  return { list, index, kind: state.kind === "chal" ? "normal" : state.kind };
}
