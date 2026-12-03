import { useMemo, useState } from "react";
import type { Study } from "../hooks/useStudy";
import type { Settings } from "../hooks/useSettings";
import type { Mode } from "../types";
import { Btn, Card, Sel } from "./ui";
import { QuizCard } from "./QuizCard";
import { planInfo } from "../lib/derive";
import { today } from "../lib/utils";
import { cn } from "../utils/cn";

const MODES: { id: Mode; icon: string; label: string }[] = [
  { id: "EN_CN", icon: "🇬🇧", label: "看英写中" },
  { id: "CN_EN", icon: "🇨🇳", label: "看中写英" },
  { id: "CHOICE", icon: "✅", label: "选择题" },
  { id: "DICT", icon: "🎧", label: "听写" },
  { id: "CARD", icon: "🃏", label: "闪卡" },
];

function Ring({ value, max }: { value: number; max: number }) {
  const r = 28,
    c = 2 * Math.PI * r,
    pct = Math.min(1, value / Math.max(1, max));
  return (
    <div className="relative h-[72px] w-[72px] shrink-0">
      <svg viewBox="0 0 72 72" className="-rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--line)" strokeWidth="7" />
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke={pct >= 1 ? "var(--ok)" : "var(--pri)"}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <b className="text-lg text-ink">{value}</b>
        <span className="mt-0.5 text-[10px] text-muted">/ {max}</span>
      </div>
    </div>
  );
}

function TodayCard({ study }: { study: Study }) {
  const { data } = study;
  const plan = useMemo(() => planInfo(data), [data]);
  const day = data.log[today()] || { n: 0, ok: 0 };
  const goal = data.opt.goal;
  const planned = Math.min(goal, plan.due + plan.nw);

  let advice: string;
  if (day.n >= goal) advice = "🎯 今日目标已完成，继续保持！";
  else if (plan.due > goal * 1.5)
    advice = `复习积压较多：${plan.due} 个到期（${plan.od} 个逾期），建议今天只复习、先不学新词`;
  else if (plan.due > 0)
    advice = `${plan.due} 个词到期待复习${plan.od ? `（其中 ${plan.od} 个已逾期）` : ""}${
      plan.nw && plan.due < goal ? `，复习完再学约 ${Math.min(plan.nw, goal - plan.due)} 个新词` : ""
    }`;
  else if (plan.nw) advice = `复习已清空，可以学 ${Math.min(goal, plan.nw)} 个新词`;
  else advice = "🎉 目前没有待复习的词";

  return (
    <Card>
      <div className="flex items-center gap-4">
        <Ring value={day.n} max={goal} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <b className="text-sm">今日目标</b>
            <button
              className="cursor-pointer text-xs text-pri hover:underline"
              onClick={() => {
                const n = parseInt(prompt("每日目标（题数）：", String(goal)) || "");
                if (n > 0) study.updateOpt({ goal: n });
              }}
            >
              修改目标
            </button>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">{advice}</p>
          {day.n > 0 && (
            <p className="mt-1 text-xs text-muted">
              今日正确率 <b className="text-ink">{Math.round((day.ok / day.n) * 100)}%</b>
            </p>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn v="pri" onClick={study.startToday} className="flex-1 min-w-40">
          🎯 开始今日任务 ({planned})
        </Btn>
        <Btn onClick={() => study.startQuiz("wrong", 10)}>📝 错词小测</Btn>
        <Btn onClick={() => study.startQuiz("scope", 20)}>🎲 范围自测</Btn>
        <Btn onClick={study.startChallenge}>⏱ 60秒挑战</Btn>
      </div>
    </Card>
  );
}

function Controls({ study }: { study: Study }) {
  const { f, data } = study;
  const [scopeOpen, setScopeOpen] = useState(false);
  const scopeText = [f.unit, f.lesson, f.group].filter((x) => x !== "ALL").join(" · ");
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-5 gap-1 rounded-2xl border border-line bg-card p-1 shadow-sm">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => study.setFilter({ mode: m.id })}
            className={cn(
              "flex cursor-pointer flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-medium transition sm:flex-row sm:justify-center sm:gap-1.5 sm:text-sm",
              f.mode === m.id ? "bg-pri text-onpri shadow" : "text-muted hover:bg-soft hover:text-ink"
            )}
          >
            <span className="text-base leading-none">{m.icon}</span>
            {m.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Sel value={f.order} onChange={(e) => study.setFilter({ order: e.target.value as typeof f.order })}>
          <option value="seq">📋 顺序</option>
          <option value="rand">🎲 随机</option>
          <option value="smart">🧠 智能复习</option>
        </Sel>
        <Btn s="sm" v="default" on={f.wrongOnly} onClick={() => study.setFilter({ wrongOnly: !f.wrongOnly })}>
          ⚠️ 错题 ({data.wrong.length})
        </Btn>
        <Btn s="sm" v="default" on={f.starOnly} onClick={() => study.setFilter({ starOnly: !f.starOnly })}>
          ⭐ 星标 ({data.stars.length})
        </Btn>
        <Btn s="sm" v="default" on={scopeOpen || !!scopeText} onClick={() => setScopeOpen((o) => !o)}>
          📂 {scopeText || "范围"}
        </Btn>
        <Btn s="sm" v="ghost" onClick={study.resetProgress} title="从头开始">
          ↺ 重置进度
        </Btn>
        <span className="ml-auto text-xs text-muted">共 {study.sess.list.length} 题</span>
      </div>

      {scopeOpen && (
        <div className="anim-pop grid gap-2 rounded-2xl border border-line bg-card p-3 shadow-sm sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-xs text-muted">
            单元
            <Sel value={f.unit} onChange={(e) => study.setFilter({ unit: e.target.value })}>
              <option value="ALL">全部 Unit</option>
              {study.units.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </Sel>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted">
            课时
            <Sel value={f.lesson} onChange={(e) => study.setFilter({ lesson: e.target.value })}>
              <option value="ALL">全部 Lesson</option>
              {study.lessons.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </Sel>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted">
            词群
            <Sel value={f.group} onChange={(e) => study.setFilter({ group: e.target.value })}>
              <option value="ALL">全部词群</option>
              {study.groups.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </Sel>
          </label>
        </div>
      )}
    </div>
  );
}

export function PracticeView({
  study,
  settings,
  fs,
  toggleFS,
  openSettings,
  goData,
}: {
  study: Study;
  settings: Settings;
  fs: boolean;
  toggleFS: () => void;
  openSettings: () => void;
  goData: () => void;
}) {
  return (
    <div className="space-y-3">
      {!fs && <TodayCard study={study} />}
      {!fs && <Controls study={study} />}
      <QuizCard study={study} settings={settings} fs={fs} toggleFS={toggleFS} openSettings={openSettings} goTab={goData} />
    </div>
  );
}
