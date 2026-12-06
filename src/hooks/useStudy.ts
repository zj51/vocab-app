import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnswerFeedbackSettings, Chal, Filters, Mode, Opts, Order, QState, Report, SessionKind, UserData, Word } from "../types";
import { loadUser, removeUserData, saveUser } from "../lib/storage";
import { DEFAULT_VOCAB } from "../data/defaultVocab";
import { playSnd } from "../lib/sound";
import { speak } from "../lib/speech";
import { BOX_DAYS, cCn, cEn, checkEnglish, cnMatch, ld, shuffle, splitCn, sv, today, wk } from "../lib/utils";
import { topEntries } from "../lib/derive";
import { countFeedbackEnter } from "../lib/answerFeedback.js";
import { loadResumeState, restoreResumeSession, saveResumeState, type ResumeTab } from "../lib/resume.js";
import { reorderWords } from "../lib/reorder.js";

/** state + ref 同步：回调/定时器里永远读到最新值 */
function useSync<T>(init: T | (() => T)) {
  const [s, setS] = useState<T>(init);
  const r = useRef<T>(s);
  const set = useCallback((f: T | ((p: T) => T)) => {
    r.current = typeof f === "function" ? (f as (p: T) => T)(r.current) : f;
    setS(r.current);
  }, []);
  return [s, set, r] as const;
}

interface Sess {
  list: Word[];
  idx: number;
  kind: SessionKind;
}

const emptyQ: QState = {
  answered: false,
  failed: false,
  usedHint: false,
  hintN: 0,
  addedWrong: false,
  revealed: false,
  fb: null,
  choices: [],
  correct: -1,
  picked: -1,
  shake: 0,
};

const MODES: Mode[] = ["EN_CN", "CN_EN", "CHOICE", "DICT", "CARD"];
const ORDERS: Order[] = ["seq", "rand", "smart"];

export const progKey = (F: Filters) =>
  [F.mode, F.order, F.wrongOnly, F.starOnly, F.unit, F.lesson, F.group].join("_");

export function useStudy(notify: (m: string) => void, answerFeedback: AnswerFeedbackSettings) {
  const [boot] = useState(() => {
    let us = ld<string[]>("zsb_users_list", ["默认用户"]);
    if (!Array.isArray(us) || !us.length) us = ["默认用户"];
    const cu = localStorage.getItem("zsb_current_user");
    return { us, u: cu && us.includes(cu) ? cu : us[0] };
  });
  const [users, setUsers] = useState<string[]>(boot.us);
  const [user, setUser] = useState(boot.u);
  const [resumeBoot] = useState(() => loadResumeState(boot.u));
  const [data, setData, dataR] = useSync<UserData>(() => loadUser(boot.u));
  const [f, setF, fR] = useSync<Filters>(() => {
    const m = localStorage.getItem("zsb_mode") as Mode,
      o = localStorage.getItem("zsb_order") as Order;
    return resumeBoot?.filters ?? {
      mode: MODES.includes(m) ? m : "EN_CN",
      order: ORDERS.includes(o) ? o : "seq",
      wrongOnly: false,
      starOnly: false,
      unit: "ALL",
      lesson: "ALL",
      group: "ALL",
    };
  });
  const [tab, setTabState, tabR] = useSync<ResumeTab>(resumeBoot?.tab ?? "practice");
  const [sess, setSess, sessR] = useSync<Sess>({ list: [], idx: 0, kind: "normal" });
  const [q, setQ, qR] = useSync<QState>(emptyQ);
  const [input, setInput, inputR] = useSync("");
  const [streak, setStreak, streakR] = useSync(0);
  const [chal, setChal, chalR] = useSync<Chal | null>(null);
  const [left, setLeft] = useState(60);
  const [report, setReport] = useState<Report | null>(null);
  const [rev, setRev] = useState(0);
  const [focusTick, setFocusTick] = useState(0);

  const restoredAtR = useRef<{ user: string; rev: number } | null>(null);
  const timerR = useRef(0);
  const feedbackTimerR = useRef(0);
  const feedbackEnterR = useRef(0);
  const chalTimerR = useRef(0);
  const quizRes = useRef<Record<string, 0 | 1>>({});
  const lastRun = useRef<() => void>(() => {});

  useEffect(() => saveUser(user, data), [user, data]);

  const patchQ = (p: Partial<QState>) => setQ((x) => ({ ...x, ...p }));
  const patchData = (fn: (d: UserData) => UserData) => setData(fn);

  /* ---------- 列表构建 ---------- */
  function sanitize(F: Filters): Filters {
    const v = dataR.current.vocab;
    let { unit, lesson, group } = F;
    if (unit !== "ALL" && !v.some((x) => x.unit === unit)) unit = "ALL";
    if (lesson !== "ALL" && !v.some((x) => (unit === "ALL" || x.unit === unit) && x.lesson === lesson)) lesson = "ALL";
    if (
      group !== "ALL" &&
      !v.some((x) => (unit === "ALL" || x.unit === unit) && (lesson === "ALL" || x.lesson === lesson) && x.group === group)
    )
      group = "ALL";
    return { ...F, unit, lesson, group };
  }

  function scoped(F = fR.current): Word[] {
    return dataR.current.vocab.filter(
      (v) =>
        (F.unit === "ALL" || v.unit === F.unit) &&
        (F.lesson === "ALL" || v.lesson === F.lesson) &&
        (F.group === "ALL" || v.group === F.group)
    );
  }

  function buildList(F: Filters, kind: SessionKind): Word[] {
    const d = dataR.current,
      wrong = new Set(d.wrong),
      stars = new Set(d.stars),
      now = Date.now();
    let list = scoped(F).filter(
      (v) => (!F.wrongOnly || wrong.has(wk(v.en))) && (!F.starOnly || stars.has(wk(v.en)))
    );
    if (F.order === "smart") {
      const dueA: Word[] = [],
        newA: Word[] = [];
      list.forEach((v) => {
        const x = d.stats[wk(v.en)];
        if (!x || !x.due) newA.push(v);
        else if (x.due <= now) dueA.push(v);
      });
      const sc = (v: Word) => {
        const k = wk(v.en),
          x = d.stats[k];
        return (now - (x.due || 0)) / 864e5 + (wrong.has(k) ? 3 : 0) + (stars.has(k) ? 2 : 0) + (x.lapse || 0) * 0.5;
      };
      list = dueA.sort((a, b) => sc(b) - sc(a)).concat(newA);
    } else if (F.order === "rand") shuffle(list);
    if (kind === "today" && F.order === "smart") list = list.slice(0, d.opt.goal);
    return list;
  }

  function makeChoices(it: Word) {
    const short = (s: string) => {
      s = cCn(s);
      return s.length > 40 ? s.slice(0, 40) + "…" : s;
    };
    const right = short(it.cn);
    const pool = dataR.current.vocab.filter((v) => short(v.cn) !== right);
    shuffle(pool);
    const opts = [right];
    for (const v of pool) {
      const t = short(v.cn);
      if (!opts.includes(t)) opts.push(t);
      if (opts.length >= 4) break;
    }
    shuffle(opts);
    return { choices: opts, correct: opts.indexOf(right) };
  }

  function loadQ(list: Word[], idx: number, kind: SessionKind, F: Filters = fR.current) {
    clearTimeout(timerR.current);
    clearTimeout(feedbackTimerR.current);
    feedbackEnterR.current = 0;
    setInput("");
    if (!list.length) {
      setSess({ list, idx: 0, kind });
      setQ({ ...emptyQ });
      saveResumeState(user, { filters: F, tab: tabR.current, kind, index: 0, words: [], currentWord: null });
      return;
    }
    if (idx >= list.length) idx = 0;
    if (idx < 0) idx = list.length - 1;
    const it = list[idx];
    const ch = F.mode === "CHOICE" ? makeChoices(it) : { choices: [], correct: -1 };
    setSess({ list, idx, kind });
    setQ({ ...emptyQ, ...ch });
    saveResumeState(user, {
      filters: F,
      tab: tabR.current,
      kind,
      index: idx,
      words: list.map((word) => wk(word.en)),
      currentWord: wk(it.en),
    });
    setFocusTick((t) => t + 1);
    if (kind === "normal" && F.order === "seq") {
      const k = progKey(F);
      if (dataR.current.prog[k] !== idx) patchData((d) => ({ ...d, prog: { ...d.prog, [k]: idx } }));
    }
    if (F.mode === "DICT" || (dataR.current.opt.autoSpeak && F.mode !== "CN_EN")) speak(cEn(it.en));
  }

  function stopChal() {
    clearInterval(chalTimerR.current);
    if (chalR.current) setChal(null);
  }

  function go(F: Filters, kind: SessionKind = "normal") {
    stopChal();
    quizRes.current = {};
    F = sanitize(F);
    setF(F);
    localStorage.setItem("zsb_mode", F.mode);
    localStorage.setItem("zsb_order", F.order);
    const list = buildList(F, kind);
    let idx = 0;
    if (F.order === "seq" && kind === "normal") {
      const p = dataR.current.prog[progKey(F)];
      if (p !== undefined && p < list.length) idx = p;
    }
    loadQ(list, idx, kind, F);
  }

  useEffect(() => {
    const previous = restoredAtR.current;
    if (previous?.user === user && previous.rev === rev) return;
    restoredAtR.current = { user, rev };
    if (previous?.user === user) {
      go(fR.current);
      return;
    }
    const saved = loadResumeState(user);
    if (saved) {
      const F = sanitize(saved.filters);
      setF(F);
      const restored = restoreResumeSession(dataR.current.vocab, saved);
      const list = restored.list.length ? restored.list : buildList(F, restored.kind);
      loadQ(list, restored.list.length ? restored.index : 0, restored.kind, F);
    } else {
      go(fR.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rev, user]);

  useEffect(
    () => () => {
      clearTimeout(timerR.current);
      clearTimeout(feedbackTimerR.current);
      clearInterval(chalTimerR.current);
    },
    []
  );

  function scheduleFeedbackHide(seconds: number) {
    clearTimeout(feedbackTimerR.current);
    feedbackTimerR.current = window.setTimeout(() => {
      if (qR.current.answered && qR.current.revealed) patchQ({ revealed: false });
    }, seconds * 1000);
  }

  function setFilter(p: Partial<Filters>) {
    const n = { ...fR.current, ...p };
    if ("unit" in p) {
      n.lesson = "ALL";
      n.group = "ALL";
    }
    if ("lesson" in p) n.group = "ALL";
    go(n);
  }

  function setTab(next: ResumeTab) {
    setTabState(next);
    const S = sessR.current;
    const current = S.list[S.idx];
    saveResumeState(user, {
      filters: fR.current,
      tab: next,
      kind: S.kind,
      index: S.idx,
      words: S.list.map((word) => wk(word.en)),
      currentWord: current ? wk(current.en) : null,
    });
  }

  /* ---------- 判题 ---------- */
  function judge(ok: boolean, once: boolean, note?: string) {
    const S = sessR.current,
      it = S.list[S.idx];
    if (!it) return;
    const en = cEn(it.en),
      k = wk(en),
      d0 = dataR.current,
      opt = d0.opt,
      Q = qR.current,
      F = fR.current,
      isChal = !!chalR.current;
    const st = { ...(d0.stats[k] || { currentFail: 0, totalFail: 0, correctStreak: 0 }) };
    const day = { ...(d0.log[today()] || { n: 0, ok: 0 }) };
    day.n++;
    let wrong = d0.wrong;
    const qp: Partial<QState> = {};
    if (S.kind === "quiz" && !(k in quizRes.current)) quizRes.current[k] = ok && !Q.usedHint ? 1 : 0;

    if (ok) {
      day.ok++;
      qp.answered = true;
      qp.revealed = true;
      if (!Q.failed) {
        const sk = streakR.current + 1;
        setStreak(sk);
        if (isChal)
          setChal((c) =>
            c ? { ...c, n: c.n + 1, ok: c.ok + 1, score: c.score + 10 + Math.min(sk, 10) * 2, maxc: Math.max(c.maxc, sk) } : c
          );
      }
      st.box = Q.failed ? 0 : Math.min((st.box || 0) + 1, 6);
      st.due = Date.now() + BOX_DAYS[st.box] * 864e5;
      st.currentFail = 0;
      st.totalFail = 0;
      st.correctStreak = (st.correctStreak || 0) + 1;
      let m = "✨ 回答正确！";
      if (wrong.includes(k)) {
        if (st.correctStreak >= 2) {
          wrong = wrong.filter((x) => x !== k);
          m += " 连续答对 2 次，已移出错题本 🎉";
        } else m += ` (连续对 ${st.correctStreak}/2，再对 1 次移出错题本)`;
      }
      qp.fb = { text: m, kind: "ok" };
      playSnd(day.n === opt.goal ? "done" : "correct");
      if (opt.rc || F.mode === "DICT") speak(en);
      if (F.mode !== "CARD") scheduleFeedbackHide(answerFeedback.correctSeconds);
      if (opt.autoNext || isChal) {
        const delay =
          F.mode === "CARD"
            ? isChal
              ? 350
              : 450
            : Math.max(isChal ? 350 : F.mode === "CHOICE" ? 900 : 1100, answerFeedback.correctSeconds * 1000);
        timerR.current = window.setTimeout(
          next,
          delay
        );
      }
    } else {
      if (!Q.failed) {
        st.box = 0;
        st.due = Date.now();
        if (isChal) setChal((c) => (c ? { ...c, n: c.n + 1 } : c));
      }
      setStreak(0);
      qp.failed = true;
      qp.shake = Q.shake + 1;
      st.currentFail++;
      st.totalFail++;
      st.lapse = (st.lapse || 0) + 1;
      st.correctStreak = 0;
      playSnd("wrong");
      let text = `❌ 回答错误 (连续错 ${st.currentFail} 次)${note ? " · " + note : ""}`;
      if (opt.rw) speak(en);
      if (once || isChal || st.currentFail >= 3) {
        qp.answered = true;
        qp.revealed = true;
        if (st.currentFail >= 3) {
          if (!wrong.includes(k)) {
            wrong = [...wrong, k];
            qp.addedWrong = true;
          }
          text = "❌ 连续错误 3 次，已加入错题本，答案已显示";
          st.currentFail = 0;
        } else text = "❌ 回答错误，请看正确答案";
        if (F.mode !== "CARD") scheduleFeedbackHide(answerFeedback.wrongSeconds);
        if ((opt.autoNext || isChal) && F.mode !== "CARD")
          timerR.current = window.setTimeout(next, Math.max(isChal ? 900 : 2200, answerFeedback.wrongSeconds * 1000));
      }
      qp.fb = { text, kind: "bad" };
    }
    patchQ(qp);
    patchData((d) => ({ ...d, stats: { ...d.stats, [k]: st }, log: { ...d.log, [today()]: day }, wrong }));
  }

  function submit() {
    const S = sessR.current,
      F = fR.current;
    if (!S.list.length || F.mode === "CHOICE" || F.mode === "CARD" || qR.current.answered) return;
    const raw = inputR.current.trim();
    if (!raw) return;
    const it = S.list[S.idx];
    if (F.mode === "EN_CN") judge(cnMatch(splitCn(raw), splitCn(cCn(it.cn))), false);
    else {
      const r = checkEnglish(raw, cEn(it.en));
      judge(r.ok, false, r.near ? "💡 很接近了，检查一下拼写" : undefined);
    }
  }

  function pick(i: number) {
    const Q = qR.current;
    if (Q.answered) return;
    patchQ({ picked: i });
    judge(i === Q.correct, true);
  }

  function showAnswer() {
    const S = sessR.current,
      Q = qR.current;
    if (!S.list.length) return;
    if (Q.revealed) return patchQ({ revealed: false });
    if (fR.current.mode === "CARD") {
      patchQ({ revealed: true });
      return;
    }
    const it = S.list[S.idx],
      k = wk(it.en);
    patchQ({ revealed: true, answered: true, failed: true });
    if (S.kind === "quiz" && !(k in quizRes.current)) quizRes.current[k] = 0;
    patchData((d) => ({
      ...d,
      stats: {
        ...d.stats,
        [k]: { ...(d.stats[k] || { currentFail: 0, totalFail: 0, correctStreak: 0 }), box: 0, due: Date.now() },
      },
    }));
    if (dataR.current.opt.rw) speak(cEn(it.en));
  }

  function hint() {
    const S = sessR.current,
      Q = qR.current;
    if (!S.list.length || Q.answered) return;
    const w = cEn(S.list[S.idx].en).replace(/\(.*?\)/g, "").trim();
    patchQ({ usedHint: true, failed: true, hintN: Math.min(Q.hintN + 1, w.length) });
  }

  function forceOk() {
    const S = sessR.current,
      Q = qR.current;
    if (!S.list.length || !Q.failed) return;
    clearTimeout(timerR.current);
    const it = S.list[S.idx],
      k = wk(it.en),
      old = dataR.current.stats[k];
    if (!old) return;
    const st = { ...old };
    st.currentFail = Math.max(0, st.currentFail - 1);
    st.totalFail = Math.max(0, st.totalFail - 1);
    st.lapse = Math.max(0, (st.lapse || 1) - 1);
    st.correctStreak = (st.correctStreak || 0) + 1;
    st.box = Math.max(st.box || 0, 1);
    st.due = Date.now() + BOX_DAYS[st.box] * 864e5;
    const wrong = Q.addedWrong ? dataR.current.wrong.filter((x) => x !== k) : dataR.current.wrong;
    const dl = dataR.current.log[today()];
    if (S.kind === "quiz") quizRes.current[k] = 1;
    patchQ({ answered: true, revealed: true, addedWrong: false, fb: { text: "✔ 已改判为正确", kind: "ok" } });
    if (fR.current.mode !== "CARD") scheduleFeedbackHide(answerFeedback.correctSeconds);
    playSnd("correct");
    patchData((d) => ({
      ...d,
      wrong,
      stats: { ...d.stats, [k]: st },
      log: dl && dl.ok < dl.n ? { ...d.log, [today()]: { ...dl, ok: dl.ok + 1 } } : d.log,
    }));
    if (dataR.current.opt.autoNext)
      timerR.current = window.setTimeout(next, Math.max(900, answerFeedback.correctSeconds * 1000));
  }

  function removeWrong() {
    const S = sessR.current;
    if (!S.list.length) return;
    const k = wk(S.list[S.idx].en);
    patchData((d) => ({
      ...d,
      wrong: d.wrong.filter((x) => x !== k),
      stats: d.stats[k] ? { ...d.stats, [k]: { ...d.stats[k], currentFail: 0, totalFail: 0 } } : d.stats,
    }));
    const nl = S.list.filter((_, i) => i !== S.idx);
    patchQ({ fb: { text: "🗑️ 已移出错题本", kind: "ok" } });
    clearTimeout(timerR.current);
    clearTimeout(feedbackTimerR.current);
    timerR.current = window.setTimeout(() => loadQ(nl, S.idx, S.kind), 350);
  }

  function next() {
    clearTimeout(timerR.current);
    const S = sessR.current;
    if (!S.list.length) return;
    if (S.kind === "quiz" && S.idx >= S.list.length - 1) return finishQuiz();
    const i = (S.idx + 1) % S.list.length;
    let list = S.list;
    if (i === 0 && fR.current.order === "rand" && S.kind === "normal") list = shuffle([...list]);
    loadQ(list, i, S.kind);
  }

  function enterNext() {
    const Q = qR.current;
    if (!Q.answered) return;
    if (Q.fb?.kind === "ok") {
      clearTimeout(timerR.current);
      const { count, shouldAdvance } = countFeedbackEnter(feedbackEnterR.current, answerFeedback.correctEnterCount);
      feedbackEnterR.current = count;
      if (!shouldAdvance) return;
    }
    next();
  }

  function prev() {
    clearTimeout(timerR.current);
    const S = sessR.current;
    if (!S.list.length) return;
    loadQ(S.list, (S.idx - 1 + S.list.length) % S.list.length, S.kind);
  }

  function speakCurrent() {
    const S = sessR.current;
    if (S.list[S.idx]) speak(cEn(S.list[S.idx].en));
  }

  function toggleStar(word?: Word) {
    const w = word || sessR.current.list[sessR.current.idx];
    if (!w) return;
    const k = wk(w.en);
    patchData((d) => ({ ...d, stars: d.stars.includes(k) ? d.stars.filter((x) => x !== k) : [...d.stars, k] }));
  }

  /* ---------- 特殊训练 ---------- */
  function beginSpecial(list: Word[], kind: SessionKind) {
    stopChal();
    clearTimeout(timerR.current);
    quizRes.current = {};
    setStreak(0);
    loadQ(list, 0, kind);
  }

  function startToday() {
    go(
      { ...fR.current, wrongOnly: false, starOnly: false, unit: "ALL", lesson: "ALL", group: "ALL", order: "smart" },
      "today"
    );
    if (!sessR.current.list.length) notify("🎉 今天需要复习的词都完成啦！");
  }

  function startQuiz(src: "wrong" | "scope" = "wrong", n = 10) {
    lastRun.current = () => startQuiz(src, n);
    const pool =
      src === "wrong"
        ? dataR.current.vocab.filter((v) => dataR.current.wrong.includes(wk(v.en)))
        : scoped().slice();
    if (!pool.length) return notify(src === "wrong" ? "错题本是空的，先去刷几题吧 👍" : "当前范围没有单词");
    shuffle(pool);
    beginSpecial(pool.slice(0, n), "quiz");
  }

  function startTop() {
    const a = topEntries(dataR.current);
    if (!a.length) return;
    beginSpecial(
      a.map((x) => x.v),
      "top"
    );
  }

  function tickChal() {
    const c = chalR.current;
    if (!c) return;
    const l = Math.max(0, c.end - Date.now());
    setLeft(Math.ceil(l / 1000));
    if (!l) finishChal();
  }

  function startChallenge() {
    lastRun.current = startChallenge;
    const list = scoped().slice();
    if (!list.length) return notify("当前范围没有单词");
    shuffle(list);
    stopChal();
    beginSpecial(list, "chal");
    setChal({ end: Date.now() + 60000, score: 0, n: 0, ok: 0, maxc: 0 });
    setLeft(60);
    chalTimerR.current = window.setInterval(tickChal, 200);
  }

  function finishChal() {
    clearInterval(chalTimerR.current);
    clearTimeout(timerR.current);
    clearTimeout(feedbackTimerR.current);
    const c = chalR.current;
    if (!c) return;
    setChal(null);
    const best = +(localStorage.getItem("zsb_chalbest") || 0),
      isNew = c.score > best;
    if (isNew) localStorage.setItem("zsb_chalbest", String(c.score));
    setReport({ type: "chal", score: c.score, n: c.n, ok: c.ok, maxc: c.maxc, best: Math.max(best, c.score), isNew });
    playSnd("done");
  }

  function finishQuiz() {
    clearTimeout(timerR.current);
    clearTimeout(feedbackTimerR.current);
    const S = sessR.current,
      r = quizRes.current;
    const good = S.list.filter((v) => r[wk(v.en)] === 1).length;
    setReport({ type: "quiz", good, n: S.list.length, bad: S.list.filter((v) => r[wk(v.en)] !== 1) });
    playSnd("done");
  }

  function closeReport() {
    setReport(null);
    go(fR.current);
  }
  function retryReport() {
    setReport(null);
    lastRun.current();
  }

  /* ---------- 词库 / 用户 / 设置 ---------- */
  const bump = () => setRev((r) => r + 1);

  function addWords(ws: Word[]) {
    if (!ws.length) return;
    patchData((d) => ({ ...d, vocab: [...d.vocab, ...ws] }));
    bump();
  }
  function editWord(i: number, nw: Word) {
    patchData((d) => {
      const old = d.vocab[i],
        ok = wk(old.en),
        nk = wk(nw.en);
      let { wrong, stats, stars } = d;
      if (ok !== nk) {
        wrong = wrong.map((x) => (x === ok ? nk : x));
        stars = stars.map((x) => (x === ok ? nk : x));
        if (stats[ok]) {
          stats = { ...stats, [nk]: stats[ok] };
          delete stats[ok];
        }
      }
      return { ...d, vocab: d.vocab.map((v, j) => (j === i ? nw : v)), wrong, stats, stars };
    });
    bump();
  }
  function delWord(i: number) {
    patchData((d) => ({ ...d, vocab: d.vocab.filter((_, j) => j !== i) }));
    bump();
  }
  function moveWord(fromIndex: number, toIndex: number) {
    const vocab = reorderWords(dataR.current.vocab, fromIndex, toIndex);
    if (vocab === dataR.current.vocab) return;
    patchData((d) => ({ ...d, vocab }));
    bump();
  }
  function restore(p: {
    vocabulary?: Word[];
    wrongWords?: string[];
    wordStats?: UserData["stats"];
    userProgress?: UserData["prog"];
    log?: UserData["log"];
    stars?: string[];
  }): boolean {
    if (!p || !Array.isArray(p.vocabulary)) return false;
    if (!confirm("将用备份覆盖当前用户的全部数据，继续吗？")) return true;
    const vocab = p.vocabulary
      .filter((v) => v && v.en && v.cn)
      .map((v) => ({ ...v, group: v.group || "默认词群", unit: v.unit || "", lesson: v.lesson || "" }));
    patchData((d) => ({
      ...d,
      vocab,
      wrong: (p.wrongWords || []).map(wk),
      stats: p.wordStats || {},
      prog: p.userProgress || {},
      log: p.log || d.log,
      stars: (p.stars || []).map(wk),
    }));
    bump();
    notify("✅ 已恢复备份");
    return true;
  }
  function resetDefault() {
    if (!confirm("确定恢复默认词库吗？学习记录将被清空。")) return;
    patchData((d) => ({ ...d, vocab: DEFAULT_VOCAB.map((x) => ({ ...x })), wrong: [], stats: {}, prog: {}, stars: [] }));
    bump();
  }
  function clearAll() {
    if (!confirm("确定清空当前用户的词库与学习记录吗？")) return;
    patchData((d) => ({ ...d, vocab: [], wrong: [], stats: {}, prog: {}, stars: [] }));
    bump();
  }
  function resetProgress() {
    const k = progKey(fR.current);
    patchData((d) => ({ ...d, prog: { ...d.prog, [k]: 0 } }));
    go(fR.current);
  }
  function updateOpt(p: Partial<Opts>) {
    patchData((d) => ({ ...d, opt: { ...d.opt, ...p } }));
  }

  function switchUser(u: string) {
    localStorage.setItem("zsb_current_user", u);
    setData(loadUser(u));
    setUser(u);
    const saved = loadResumeState(u);
    if (saved) {
      setF(saved.filters);
      setTabState(saved.tab);
    } else {
      setF((x) => ({ ...x, unit: "ALL", lesson: "ALL", group: "ALL", wrongOnly: false, starOnly: false }));
      setTabState("practice");
    }
  }
  function addUser(name: string) {
    const n = name.trim();
    if (!n) return;
    if (!users.includes(n)) {
      const us = [...users, n];
      setUsers(us);
      sv("zsb_users_list", us);
    }
    switchUser(n);
  }
  function delUser() {
    if (users.length < 2) return notify("至少保留一个用户");
    if (!confirm(`确定删除用户「${user}」及其全部数据吗？此操作不可恢复。`)) return;
    removeUserData(user);
    const us = users.filter((u) => u !== user);
    setUsers(us);
    sv("zsb_users_list", us);
    switchUser(us[0]);
  }

  /* ---------- 派生 ---------- */
  const units = useMemo(() => [...new Set(data.vocab.map((v) => v.unit).filter(Boolean))], [data.vocab]);
  const lessons = useMemo(
    () => [...new Set(data.vocab.filter((v) => f.unit === "ALL" || v.unit === f.unit).map((v) => v.lesson).filter(Boolean))],
    [data.vocab, f.unit]
  );
  const groups = useMemo(
    () => [
      ...new Set(
        data.vocab
          .filter((v) => (f.unit === "ALL" || v.unit === f.unit) && (f.lesson === "ALL" || v.lesson === f.lesson))
          .map((v) => v.group)
          .filter(Boolean)
      ),
    ],
    [data.vocab, f.unit, f.lesson]
  );
  const wrongSet = useMemo(() => new Set(data.wrong), [data.wrong]);
  const starSet = useMemo(() => new Set(data.stars), [data.stars]);
  const cur: Word | undefined = sess.list[sess.idx];

  return {
    users, user, data, f, tab, sess, cur, q, input, setInput, streak, chal, left, report, focusTick,
    units, lessons, groups, wrongSet, starSet,
    setFilter, setTab, judge, submit, pick, showAnswer, hint, forceOk, removeWrong, next, enterNext, prev, speakCurrent, toggleStar,
    startToday, startQuiz, startTop, startChallenge, closeReport, retryReport, resetProgress, updateOpt,
    addWords, editWord, delWord, moveWord, restore, resetDefault, clearAll, switchUser, addUser, delUser,
    scoped: () => scoped(),
    flip: showAnswer,
  };
}

export type Study = ReturnType<typeof useStudy>;
