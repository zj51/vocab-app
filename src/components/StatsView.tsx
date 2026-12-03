import { useMemo, useState } from "react";
import type { Study } from "../hooks/useStudy";
import { Btn, Card } from "./ui";
import { masteryDist, streakDays, topEntries } from "../lib/derive";
import { cCn, cEn, dateKey, today } from "../lib/utils";
import { cn } from "../utils/cn";

function Tile({ v, l, c }: { v: string | number; l: string; c?: string }) {
  return (
    <div className="rounded-xl bg-soft px-2 py-3 text-center">
      <b className={cn("block text-2xl", c || "text-pri")}>{v}</b>
      <span className="text-xs text-muted">{l}</span>
    </div>
  );
}

function Calendar({ study }: { study: Study }) {
  const [off, setOff] = useState(0);
  const { log, opt } = study.data;
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + off, 1);
  const y = d.getFullYear(),
    m = d.getMonth();
  const first = (d.getDay() + 6) % 7,
    days = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 1; i <= days; i++) {
    const key = dateKey(new Date(y, m, i));
    const n = log[key]?.n || 0;
    const lv = !n ? 0 : n < opt.goal / 2 ? 1 : n < opt.goal ? 2 : 3;
    cells.push(
      <div
        key={i}
        title={`${key}：${n} 题`}
        className={cn(
          "rounded-lg py-2 text-center text-xs",
          lv === 0 && "bg-bg text-muted",
          lv === 1 && "bg-[#c7d2fe] text-slate-800",
          lv === 2 && "bg-[#818cf8] text-white",
          lv === 3 && "bg-ok text-white",
          key === today() && "outline-2 outline-pri"
        )}
      >
        {i}
      </div>
    );
  }
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <Btn s="sm" onClick={() => setOff((o) => o - 1)}>
          ◀
        </Btn>
        <b className="text-sm">
          📅 {y} 年 {m + 1} 月打卡
        </b>
        <Btn s="sm" onClick={() => setOff((o) => Math.min(0, o + 1))} disabled={off >= 0}>
          ▶
        </Btn>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {["一", "二", "三", "四", "五", "六", "日"].map((x) => (
          <em key={x} className="text-center text-xs not-italic text-muted">
            {x}
          </em>
        ))}
        {Array.from({ length: first }, (_, i) => (
          <i key={"e" + i} />
        ))}
        {cells}
      </div>
      <div className="mt-3 flex items-center justify-end gap-2 text-[11px] text-muted">
        少
        <i className="h-3 w-3 rounded bg-[#c7d2fe]" />
        <i className="h-3 w-3 rounded bg-[#818cf8]" />
        <i className="h-3 w-3 rounded bg-ok" />
        达标
      </div>
    </Card>
  );
}

export function StatsView({ study, goPractice }: { study: Study; goPractice: () => void }) {
  const { data } = study;
  const t = data.log[today()] || { n: 0, ok: 0 };
  const dist = useMemo(() => masteryDist(data), [data]);
  const top = useMemo(() => topEntries(data), [data]);
  const days = [...Array(7)].map((_, i) => ({ k: today(6 - i), n: data.log[today(6 - i)]?.n || 0 }));
  const mx = Math.max(...days.map((d) => d.n), 1);
  const total = Math.max(1, data.vocab.length);
  const allTime = Object.values(data.log).reduce((a, b) => a + b.n, 0);
  const best = +(localStorage.getItem("zsb_chalbest") || 0);

  const seg = [
    { k: "mastered", l: "已掌握", c: "bg-ok", n: dist.mastered },
    { k: "review", l: "巩固中", c: "bg-pri", n: dist.review },
    { k: "learning", l: "学习中", c: "bg-warn", n: dist.learning },
    { k: "fresh", l: "未学", c: "bg-line", n: dist.fresh },
  ];

  return (
    <div className="space-y-3">
      <Card>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Tile v={t.n} l="今日已刷" />
          <Tile v={t.n ? Math.round((t.ok / t.n) * 100) + "%" : "–"} l="今日正确率" />
          <Tile v={streakDays(data.log)} l="连续打卡(天)" c="text-warn" />
          <Tile v={dist.mastered} l="已掌握" c="text-ok" />
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-2.5">
          <Tile v={allTime} l="累计答题" />
          <Tile v={data.vocab.length} l="词库总量" />
          <Tile v={best || "–"} l="挑战最高分" c="text-bad" />
        </div>
      </Card>

      <Card>
        <b className="text-sm">🧠 掌握度分布</b>
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-line">
          {seg.map((s) => (
            <div key={s.k} className={s.c} style={{ width: `${(s.n / total) * 100}%` }} title={`${s.l} ${s.n}`} />
          ))}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {seg.map((s) => (
            <span key={s.k} className="flex items-center gap-1.5">
              <i className={cn("h-2.5 w-2.5 rounded-full", s.c)} />
              {s.l} <b className="text-ink">{s.n}</b>
            </span>
          ))}
        </div>
      </Card>

      <Card>
        <b className="text-sm">📈 近 7 天刷题量</b>
        <div className="mt-3 flex h-28 items-end gap-2">
          {days.map((d, i) => (
            <div key={d.k} className="flex flex-1 flex-col items-center gap-1" title={`${d.k}：${d.n} 题`}>
              <span className="text-[11px] text-muted">{d.n || ""}</span>
              <div
                className={cn("w-full rounded-t-md", i === 6 ? "bg-pri" : "bg-pri/50")}
                style={{ height: `${Math.max(3, (d.n / mx) * 72)}px` }}
              />
              <span className="text-[10px] text-muted">{d.k.slice(5)}</span>
            </div>
          ))}
        </div>
      </Card>

      <Calendar study={study} />

      <Card>
        <div className="flex items-center justify-between">
          <b className="text-sm">🔥 最易错词 Top {top.length || 10}</b>
          {top.length > 0 && (
            <Btn
              s="sm"
              v="soft"
              onClick={() => {
                study.startTop();
                goPractice();
              }}
            >
              只刷这些词
            </Btn>
          )}
        </div>
        {top.length ? (
          <ul className="mt-3 divide-y divide-line">
            {top.map((x, i) => (
              <li key={x.v.en} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-5 text-muted">{i + 1}</span>
                <b className="w-28 shrink-0 truncate">{cEn(x.v.en)}</b>
                <span className="min-w-0 flex-1 truncate text-muted">{cCn(x.v.cn)}</span>
                <span className="shrink-0 rounded-full bg-badbg px-2 py-0.5 text-[11px] text-bad">错 {x.n} 次</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">还没有错词记录，继续加油 👍</p>
        )}
      </Card>
    </div>
  );
}
