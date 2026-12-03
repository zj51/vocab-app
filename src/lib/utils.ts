import type { Word } from "../types";

export const ld = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v === null ? d : (JSON.parse(v) as T);
  } catch {
    return d;
  }
};
export const sv = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* ignore quota errors */
  }
};

const p2 = (n: number) => String(n).padStart(2, "0");
export const dateKey = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const today = (o = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - o);
  return dateKey(d);
};

export const cEn = (s: string) => (s || "").replace(/[:：]$/, "").trim();
export const cCn = (s: string) => (s || "").replace(/^[:：]/, "").trim();
export const wk = (s: string) => (s || "").replace(/[:：]/g, "").trim().toLowerCase();

export function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- 判题 ---------- */
export function splitCn(str: string): string[] {
  if (!str) return [];
  const s = str
    .replace(/[(（].*?[)）]/g, " ")
    .replace(/\b(vt|vi|v|n|adj|adv|prep|conj|pron|art|num|abbr|a|s|pl)\b\s*\.?/gi, " ")
    .replace(/[a-zA-Z]+\./g, " ");
  return s
    .split(/[；;,，/／\s]+/)
    .map((p) => p.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "").toLowerCase())
    .filter(Boolean);
}

export function cnMatch(U: string[], T: string[]): boolean {
  return U.some((u) =>
    T.some((t) => {
      if (u === t) return true;
      if (/[不非无未没]/.test(u) || /[不非无未没]/.test(t)) return false;
      return (t.includes(u) || u.includes(t)) && Math.abs(u.length - t.length) <= 2;
    })
  );
}

export const normEn = (x: string) =>
  x
    .toLowerCase()
    .replace(/[\uff01-\uff5e]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[\s:.,;!?'’-]/g, "");

export function lev(a: string, b: string): number {
  const m = a.length,
    n = b.length;
  const d: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return d[n];
}

export function checkEnglish(raw: string, en: string): { ok: boolean; near: boolean } {
  const k = wk(en);
  const targets = [k, k.replace(/\(.*?\)/g, ""), k.replace(/[()]/g, "")].map(normEn);
  const u = normEn(raw);
  if (targets.includes(u)) return { ok: true, near: false };
  const near = targets.some((t) => t.length >= 4 && lev(t, u) === 1);
  return { ok: false, near };
}

/* ---------- 导入解析 ---------- */
export function parseText(text: string, existing: Word[]): Word[] {
  let U = "Unit 1",
    L = "Lesson 1",
    G = "默认词群";
  const added: Word[] = [];
  const hasPos = /\b(n|v|vt|vi|adj|adv|prep|conj|pron)\b/i;
  text.split(/\r?\n/).forEach((raw) => {
    const line = raw.trim();
    if (!line) return;
    const um = line.match(/Unit\s*(\d+)/i),
      lm = line.match(/Lesson\s*(\d+)/i);
    if (um) U = `Unit ${um[1]}`;
    if (lm) {
      L = `Lesson ${lm[1]}`;
      G = "默认词群";
    }
    if ((um || lm) && !/[\u4e00-\u9fa5]/.test(line) && !hasPos.test(line)) return;
    if (line.includes("词以群记")) {
      const p = line.split(/词以群记\s*\d*\s*/);
      G = (p[1] || "").trim() || line;
      return;
    }
    if (line.includes("词群")) {
      G = line.replace(/词群[:：]/g, "").trim();
      return;
    }
    if (line.endsWith("相关") && !hasPos.test(line)) {
      G = line.replace(/^[\d.\s、]+/, "").trim();
      return;
    }
    const c = line.search(
      /(\b(n|v|vt|vi|adj|adv|prep|conj|pron)\b\s*\.|\b[a-z]{1,4}\.\s*[\u4e00-\u9fa5]|[\u4e00-\u9fa5])/i
    );
    if (c > 0) {
      const en = line.slice(0, c).trim(),
        cn = line.slice(c).trim();
      const dup = (v: Word) => v.en.toLowerCase() === en.toLowerCase() && v.unit === U && v.lesson === L;
      if (en && cn && !existing.some(dup) && !added.some(dup)) added.push({ en, cn, unit: U, lesson: L, group: G });
    }
  });
  return added;
}

export function download(name: string, text: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}

export const BOX_DAYS = [0, 1, 2, 4, 7, 15, 30];
