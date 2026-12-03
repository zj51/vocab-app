import type { UserData, Word } from "../types";
import { today, wk } from "./utils";

export function planInfo(d: UserData) {
  const now = Date.now();
  let due = 0,
    od = 0,
    nw = 0;
  d.vocab.forEach((v) => {
    const x = d.stats[wk(v.en)];
    if (!x || !x.due) nw++;
    else if (x.due <= now) {
      due++;
      if (now - x.due > 2 * 864e5) od++;
    }
  });
  return { due, od, nw };
}

export function topEntries(d: UserData): { v: Word; n: number }[] {
  const m = new Map(d.vocab.map((v) => [wk(v.en), v]));
  return Object.entries(d.stats)
    .filter(([k, x]) => (x.lapse || 0) > 0 && m.has(k))
    .sort((a, b) => (b[1].lapse || 0) - (a[1].lapse || 0))
    .slice(0, 10)
    .map(([k, x]) => ({ v: m.get(k)!, n: x.lapse || 0 }));
}

export function streakDays(log: UserData["log"]) {
  let s = 0;
  for (let i = log[today()] ? 0 : 1; (log[today(i)]?.n ?? 0) > 0; i++) s++;
  return s;
}

export function masteryDist(d: UserData) {
  const r = { fresh: 0, learning: 0, review: 0, mastered: 0 };
  d.vocab.forEach((v) => {
    const x = d.stats[wk(v.en)];
    if (!x || !x.due) r.fresh++;
    else if ((x.box || 0) >= 5) r.mastered++;
    else if ((x.box || 0) >= 3) r.review++;
    else r.learning++;
  });
  return r;
}

export type WStatus = "fresh" | "learning" | "review" | "mastered";
export function wordStatus(d: UserData, v: Word): WStatus {
  const x = d.stats[wk(v.en)];
  if (!x || !x.due) return "fresh";
  if ((x.box || 0) >= 5) return "mastered";
  if ((x.box || 0) >= 3) return "review";
  return "learning";
}

export function backupObj(d: UserData) {
  return {
    vocabulary: d.vocab,
    wrongWords: d.wrong,
    wordStats: d.stats,
    userProgress: d.prog,
    log: d.log,
    stars: d.stars,
  };
}
