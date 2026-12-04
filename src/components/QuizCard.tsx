import { useEffect, useRef, useState } from "react";
import type { Study } from "../hooks/useStudy";
import type { Settings } from "../hooks/useSettings";
import { Btn, Dots } from "./ui";
import { cn } from "../utils/cn";
import { cCn, cEn, wk } from "../lib/utils";
import { speak } from "../lib/speech";
import { lookup, type DictInfo } from "../lib/dict";

const PROMPT = {
  EN_CN: "看英文，写中文（匹配任意一个词义即可）",
  CN_EN: "看中文，写出对应英文单词",
  CHOICE: "选择正确的中文释义",
  DICT: "听发音，拼写出英文单词",
  CARD: "闪卡：先在心里回忆，再翻面自评",
} as const;

const KIND_LABEL = {
  normal: "",
  today: "🎯 今日任务",
  quiz: "📝 小测中",
  chal: "⏱ 60 秒挑战",
  top: "🔥 最易错词",
} as const;

function DictBox({ word }: { word: string }) {
  const [st, setSt] = useState<"idle" | "loading" | "done" | "fail">("idle");
  const [info, setInfo] = useState<DictInfo | null>(null);
  async function run() {
    setSt("loading");
    const r = await lookup(word);
    setInfo(r);
    setSt(r ? "done" : "fail");
  }
  if (st === "idle")
    return (
      <Btn s="sm" v="soft" className="mt-3" onClick={run}>
        📖 查音标 / 例句
      </Btn>
    );
  if (st === "loading") return <div className="mt-3 text-xs text-muted">查询中…</div>;
  if (st === "fail" || !info) return <div className="mt-3 text-xs text-muted">暂时查不到（可能离线或词条不存在）</div>;
  return (
    <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
      <div className="flex items-center gap-2">
        {info.phonetic && <span className="font-mono text-pri">{info.phonetic}</span>}
        {info.audio && (
          <Btn s="sm" v="ghost" onClick={() => void new Audio(info.audio).play().catch(() => {})}>
            🔈 真人发音
          </Btn>
        )}
      </div>
      {info.meanings.map((m, i) => (
        <div key={i} className="leading-relaxed">
          <span className="mr-1.5 rounded bg-soft px-1.5 py-0.5 text-[11px] text-pri">{m.pos}</span>
          <span>{m.def}</span>
          {m.example && <div className="ml-1 text-xs italic text-muted">“{m.example}”</div>}
        </div>
      ))}
    </div>
  );
}

export function QuizCard({
  study,
  settings,
  fs,
  toggleFS,
  openSettings,
  goTab,
}: {
  study: Study;
  settings: Settings;
  fs: boolean;
  toggleFS: () => void;
  openSettings: () => void;
  goTab: () => void;
}) {
  const { f, sess, cur, q, input, data, chal, left, streak } = study;
  const inputRef = useRef<HTMLInputElement>(null);
  const textMode = f.mode === "EN_CN" || f.mode === "CN_EN" || f.mode === "DICT";

  useEffect(() => {
    if (textMode) inputRef.current?.focus();
  }, [study.focusTick, textMode]);

  const total = sess.list.length;
  const en = cur ? cEn(cur.en) : "";
  const k = cur ? wk(cur.en) : "";
  const st = cur ? data.stats[k] : undefined;
  const box = st && st.due ? st.box || 0 : null;
  const isWrong = cur ? study.wrongSet.has(k) : false;
  const starred = cur ? study.starSet.has(k) : false;

  const title = !cur ? "" : f.mode === "CN_EN" ? cCn(cur.cn) : f.mode === "DICT" ? "🎧 听音写词" : en;
  const hintStr = (() => {
    if (!cur || !q.hintN) return "";
    const w = en.replace(/\(.*?\)/g, "").trim();
    let c = 0;
    return [...w].map((ch) => (ch === " " ? " " : c++ < q.hintN ? ch : "_")).join(" ");
  })();

  const emptyMsg = f.wrongOnly
    ? "🎉 错题本已清空！"
    : f.order === "smart" && data.vocab.length
      ? "🎉 今日复习已完成！"
      : data.vocab.length
        ? "（当前范围没有匹配的单词）"
        : "词库是空的，去「词库 / 数据」页导入单词吧";

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-card",
        fs
          ? "fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-auto bg-[radial-gradient(ellipse_at_50%_0%,var(--soft),var(--card)_65%)] p-5"
          : "rounded-2xl border border-line shadow-sm"
      )}
    >
      <div className="absolute inset-x-0 top-0 h-1.5 bg-line">
        <div
          className="h-full bg-gradient-to-r from-pri to-ok transition-all duration-300"
          style={{ width: total ? `${((sess.idx + 1) / total) * 100}%` : "0%" }}
        />
      </div>

      {/* 顶栏 */}
      <div className={cn("flex w-full items-center justify-between gap-2 px-4 pb-1 pt-4", fs && "absolute inset-x-0 top-1 px-5")}>
        <div className="min-w-0 text-xs text-muted sm:text-sm">
          {sess.kind !== "normal" && (
            <button
              onClick={() => study.setFilter({})}
              className="mr-2 cursor-pointer rounded-full bg-soft px-2.5 py-0.5 font-medium text-pri hover:brightness-95"
              title="点击退出，回到普通练习"
            >
              {KIND_LABEL[sess.kind]} ✕
            </button>
          )}
          <span className="hidden sm:inline">{PROMPT[f.mode]}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {streak >= 2 && <span className="mr-1 text-sm font-bold text-bad">🔥{streak}</span>}
          <span className="mr-1 text-xs tabular-nums text-muted">{total ? `${sess.idx + 1} / ${total}` : "0 / 0"}</span>
          {fs && (
            <Btn s="sm" v="ghost" onClick={openSettings}>
              ⚙️
            </Btn>
          )}
          <Btn s="sm" v="ghost" className="!text-base" onClick={() => study.toggleStar()} title="星标此词" disabled={!cur}>
            {starred ? "⭐" : "☆"}
          </Btn>
          <Btn s="sm" v="ghost" on={!settings.hideTags} onClick={settings.toggleTags} title="显示/隐藏标签">
            🏷️
          </Btn>
          <Btn s="sm" v="ghost" onClick={() => settings.changeFsz(-0.25)}>
            A-
          </Btn>
          <Btn s="sm" v="ghost" onClick={() => settings.changeFsz(0.25)}>
            A+
          </Btn>
          <Btn s="sm" v="ghost" onClick={toggleFS} title="全屏专注">
            {fs ? "✕ 退出" : "⛶"}
          </Btn>
        </div>
      </div>

      <div className="mx-auto w-full max-w-2xl px-4 pb-5 pt-4 text-center sm:px-6 sm:pb-7">
        {chal && (
          <div className="mb-3">
            <div className="flex items-center justify-between text-sm font-bold text-pri">
              <span>⏱ {left} 秒</span>
              <span>得分 {chal.score}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
              <div className="h-full bg-warn transition-all duration-200" style={{ width: `${(left / 60) * 100}%` }} />
            </div>
          </div>
        )}

        {!cur ? (
          <div className="py-16">
            <div className="text-2xl font-bold">{emptyMsg}</div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {(f.wrongOnly || f.starOnly || f.unit !== "ALL" || f.order === "smart") && (
                <Btn onClick={() => study.setFilter({ wrongOnly: false, starOnly: false, unit: "ALL", order: "seq" })}>
                  ↺ 回到全部词库（顺序）
                </Btn>
              )}
              {!data.vocab.length && (
                <Btn v="pri" onClick={goTab}>
                  去导入单词
                </Btn>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* 标签 */}
            {!settings.hideTags && (
              <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5">
                {[cur.unit, cur.lesson, cur.group].filter(Boolean).map((t, i) => (
                  <span key={i} className="rounded-full bg-soft px-2.5 py-0.5 text-[11px] text-pri">
                    {t}
                  </span>
                ))}
                <Dots box={box} />
                {isWrong && <span className="rounded-full bg-badbg px-2.5 py-0.5 text-[11px] text-bad">错题</span>}
              </div>
            )}

            {/* 题干 */}
            <div
              key={`w${q.shake}`}
              className={cn("anim-slide mb-6 mt-6 flex items-center justify-center gap-3", q.shake > 0 && "anim-shake")}
            >
              <div
                className="break-words font-bold leading-tight"
                style={{ fontSize: `${fs ? settings.fsz * 1.8 : settings.fsz * 1.25}rem` }}
              >
                {title}
              </div>
              <button
                onClick={study.speakCurrent}
                title="朗读 (快捷键 P)"
                className="h-10 w-10 shrink-0 cursor-pointer rounded-full border border-line bg-soft text-lg transition hover:scale-110"
              >
                🔊
              </button>
            </div>

            {hintStr && <div className="mb-5 font-mono text-2xl font-bold tracking-widest text-pri">{hintStr}</div>}

            {/* 作答区 */}
            {textMode && (
              <div className="mb-3 flex gap-2">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => study.setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      q.answered ? study.enterNext() : study.submit();
                    }
                  }}
                  placeholder={f.mode === "EN_CN" ? "输入中文释义，回车提交…" : "输入英文单词，回车提交…"}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className={cn(
                    "min-w-0 flex-1 rounded-xl border-2 bg-card px-4 py-3.5 text-lg text-ink outline-none transition focus:border-pri focus:ring-4 focus:ring-pri/15 sm:text-xl",
                    q.fb?.kind === "ok" ? "border-ok" : q.fb?.kind === "bad" ? "border-bad" : "border-line",
                    fs && "py-5 text-2xl"
                  )}
                />
                <Btn v="pri" className="!px-6 !text-base" onClick={study.submit} disabled={q.answered}>
                  提交
                </Btn>
              </div>
            )}

            {f.mode === "CHOICE" && (
              <div className="mb-3 grid gap-2.5 sm:grid-cols-2">
                {q.choices.map((t, i) => (
                  <button
                    key={i}
                    disabled={q.answered}
                    onClick={() => study.pick(i)}
                    className={cn(
                      "cursor-pointer rounded-xl border-2 px-4 py-4 text-left text-base transition enabled:hover:border-pri enabled:active:scale-[0.98]",
                      fs && "py-5 text-lg",
                      q.answered && i === q.correct
                        ? "border-ok bg-okbg"
                        : q.answered && i === q.picked
                          ? "border-bad bg-badbg"
                          : "border-line bg-card"
                    )}
                  >
                    <span className="mr-2 font-mono text-muted">{i + 1}</span>
                    {t}
                  </button>
                ))}
              </div>
            )}

            {f.mode === "CARD" && !q.answered && (
              <div className="mb-3">
                {!q.revealed ? (
                  <Btn v="pri" s="lg" className="w-full" onClick={study.flip}>
                    👁 翻面查看释义 <span className="text-xs opacity-70">（空格 / Enter）</span>
                  </Btn>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Btn s="lg" v="danger" onClick={() => study.judge(false, true)}>
                      😵 不认识 <span className="text-xs opacity-70">1</span>
                    </Btn>
                    <Btn s="lg" v="pri" className="!border-ok !bg-ok" onClick={() => study.judge(true, false)}>
                      😎 认识 <span className="text-xs opacity-70">2</span>
                    </Btn>
                  </div>
                )}
              </div>
            )}

            {/* 反馈 */}
            <div
              className={cn(
                "mb-3 min-h-8 text-base font-semibold leading-relaxed sm:text-lg",
                q.fb?.kind === "ok" && "text-ok",
                q.fb?.kind === "bad" && "text-bad"
              )}
            >
              {q.fb?.text}
            </div>

            {/* 答案详情 */}
            {q.revealed && (
              <div key={en} className="anim-pop mb-3 rounded-xl border border-line bg-bg p-4 text-left">
                <div className="flex items-center gap-2">
                  <b className="text-xl">{en}</b>
                  <button onClick={() => speak(en)} className="cursor-pointer text-base">
                    🔊
                  </button>
                </div>
                <div className="mt-1 leading-relaxed">{cCn(cur.cn)}</div>
                {!settings.hideTags && (
                  <div className="mt-1 text-xs text-muted">
                    {[cur.unit, cur.lesson].filter(Boolean).join(" ")} | {cur.group}
                  </div>
                )}
                <DictBox key={en} word={en} />
              </div>
            )}

            {/* 操作 */}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Btn onClick={study.prev}>⬅️ 上一个</Btn>
              {f.mode !== "CHOICE" && f.mode !== "CARD" && (
                <Btn onClick={study.showAnswer}>{q.revealed ? "收起答案" : "查看答案"}</Btn>
              )}
              {(f.mode === "CN_EN" || f.mode === "DICT") && (
                <Btn onClick={study.hint} disabled={q.answered}>
                  💡 提示
                </Btn>
              )}
              {q.failed && q.fb?.kind === "bad" && f.mode !== "CARD" && (
                <Btn onClick={study.forceOk}>✔ 我其实会</Btn>
              )}
              {sess.kind === "normal" && f.wrongOnly && (
                <Btn v="danger" onClick={study.removeWrong}>
                  🗑️ 移出错题本
                </Btn>
              )}
              <Btn v="pri" onClick={study.next} className="min-w-28">
                下一个 ➡️
              </Btn>
            </div>
            {!fs && (
              <div className="mt-4 hidden text-[11px] text-muted md:block">
                Enter 提交 / 下一题 · ← → 切换 · P 朗读 · Alt+A 查看答案 · Alt+F 全屏 · 选择题按 1-4 · 闪卡 空格翻面、1/2 自评
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
