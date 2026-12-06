import { useMemo, useState } from "react";
import type { Study } from "../hooks/useStudy";
import type { Word } from "../types";
import { Btn, Card, Dots, Modal, Sel, inputCls } from "./ui";
import { wordStatus, type WStatus } from "../lib/derive";
import { cCn, cEn, wk } from "../lib/utils";
import { speak } from "../lib/speech";
import { getLibraryGroups, getLibraryLessons, matchesLibraryLocation } from "../lib/libraryFilters.js";

type Filter = "all" | "wrong" | "star" | WStatus;
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "wrong", label: "⚠️ 错题" },
  { id: "star", label: "⭐ 星标" },
  { id: "fresh", label: "未学" },
  { id: "learning", label: "学习中" },
  { id: "review", label: "巩固中" },
  { id: "mastered", label: "已掌握" },
];

const blank: Word = { en: "", cn: "", unit: "", lesson: "", group: "" };

export function LibraryView({ study }: { study: Study }) {
  const { data } = study;
  const [q, setQ] = useState("");
  const [flt, setFlt] = useState<Filter>("all");
  const [unit, setUnit] = useState("ALL");
  const [lesson, setLesson] = useState("ALL");
  const [group, setGroup] = useState("ALL");
  const [limit, setLimit] = useState(50);
  const [edit, setEdit] = useState<{ i: number | null; w: Word } | null>(null);

  const units = useMemo(() => [...new Set(data.vocab.map((word) => word.unit).filter(Boolean))], [data.vocab]);
  const lessons = useMemo(() => getLibraryLessons(data.vocab, unit), [data.vocab, unit]);
  const groups = useMemo(() => getLibraryGroups(data.vocab, unit, lesson), [data.vocab, unit, lesson]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const out: { v: Word; i: number }[] = [];
    data.vocab.forEach((v, i) => {
      if (!matchesLibraryLocation(v, unit, lesson, group)) return;
      if (s && !v.en.toLowerCase().includes(s) && !v.cn.toLowerCase().includes(s)) return;
      const k = wk(v.en);
      if (flt === "wrong" && !study.wrongSet.has(k)) return;
      if (flt === "star" && !study.starSet.has(k)) return;
      if (["fresh", "learning", "review", "mastered"].includes(flt) && wordStatus(data, v) !== flt) return;
      out.push({ v, i });
    });
    return out;
  }, [data, q, flt, unit, lesson, group, study.wrongSet, study.starSet]);

  function save() {
    if (!edit) return;
    const w = {
      en: edit.w.en.trim(),
      cn: edit.w.cn.trim(),
      unit: edit.w.unit.trim(),
      lesson: edit.w.lesson.trim(),
      group: edit.w.group.trim() || "默认词群",
    };
    if (!w.en || !w.cn) return;
    if (edit.i === null) study.addWords([w]);
    else study.editWord(edit.i, w);
    setEdit(null);
  }

  const field = (key: keyof Word, label: string, ph?: string) => (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label}
      <input
        className={inputCls}
        placeholder={ph}
        value={edit?.w[key] ?? ""}
        onChange={(e) => setEdit((x) => x && { ...x, w: { ...x.w, [key]: e.target.value } })}
      />
    </label>
  );

  return (
    <div className="space-y-3">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted">
            词库 <b className="text-ink">{data.vocab.length}</b> 词 · 筛选后 <b className="text-ink">{rows.length}</b>
          </span>
          <Btn v="pri" s="sm" onClick={() => setEdit({ i: null, w: { ...blank, unit: "Unit 1", lesson: "Lesson 1", group: "默认词群" } })}>
            ＋ 添加单词
          </Btn>
        </div>
        <input
          className={inputCls + " mt-3"}
          placeholder="🔍 搜索英文或中文…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setLimit(50);
          }}
        />
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-xs text-muted">
            单元
            <Sel
              value={unit}
              onChange={(e) => {
                setUnit(e.target.value);
                setLesson("ALL");
                setGroup("ALL");
                setLimit(50);
              }}
            >
              <option value="ALL">全部单元</option>
              {units.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </Sel>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted">
            课时
            <Sel
              value={lesson}
              onChange={(e) => {
                setLesson(e.target.value);
                setGroup("ALL");
                setLimit(50);
              }}
            >
              <option value="ALL">全部课时</option>
              {lessons.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </Sel>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted">
            词组
            <Sel value={group} onChange={(e) => { setGroup(e.target.value); setLimit(50); }}>
              <option value="ALL">全部词组</option>
              {groups.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </Sel>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <Btn
              key={f.id}
              s="sm"
              on={flt === f.id}
              onClick={() => {
                setFlt(f.id);
                setLimit(50);
              }}
            >
              {f.label}
            </Btn>
          ))}
        </div>
      </Card>

      <Card className="!p-0 overflow-hidden">
        {rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">没有匹配的单词</p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.slice(0, limit).map(({ v, i }, rowIndex) => {
              const k = wk(v.en),
                x = data.stats[k];
              return (
                <li key={i} className="flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-soft/50 sm:px-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <b className="truncate">{cEn(v.en)}</b>
                      {study.wrongSet.has(k) && <span className="rounded-full bg-badbg px-1.5 text-[10px] text-bad">错题</span>}
                      <Dots box={x && x.due ? x.box || 0 : null} />
                    </div>
                    <div className="truncate text-xs text-muted" title={v.cn}>
                      {cCn(v.cn)}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col">
                    <Btn
                      s="sm"
                      v="ghost"
                      className="!px-1.5 !py-0"
                      title="上移单词"
                      aria-label={`上移 ${cEn(v.en)}`}
                      disabled={rowIndex === 0}
                      onClick={() => study.moveWord(i, rows[rowIndex - 1].i)}
                    >
                      ↑
                    </Btn>
                    <Btn
                      s="sm"
                      v="ghost"
                      className="!px-1.5 !py-0"
                      title="下移单词"
                      aria-label={`下移 ${cEn(v.en)}`}
                      disabled={rowIndex === rows.length - 1}
                      onClick={() => study.moveWord(i, rows[rowIndex + 1].i)}
                    >
                      ↓
                    </Btn>
                  </div>
                  <Btn s="sm" v="ghost" onClick={() => study.toggleStar(v)}>
                    {study.starSet.has(k) ? "⭐" : "☆"}
                  </Btn>
                  <Btn s="sm" v="ghost" onClick={() => speak(cEn(v.en))}>
                    🔊
                  </Btn>
                  <Btn s="sm" v="ghost" onClick={() => setEdit({ i, w: { ...v } })}>
                    编辑
                  </Btn>
                  <Btn
                    s="sm"
                    v="ghost"
                    className="!text-bad"
                    onClick={() => confirm(`删除「${v.en}」？`) && study.delWord(i)}
                  >
                    删
                  </Btn>
                </li>
              );
            })}
          </ul>
        )}
        {rows.length > limit && (
          <div className="border-t border-line p-3 text-center">
            <Btn s="sm" onClick={() => setLimit((l) => l + 100)}>
              加载更多（还有 {rows.length - limit} 条）
            </Btn>
          </div>
        )}
      </Card>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.i === null ? "添加单词" : "编辑单词"}>
        <div className="grid gap-3 sm:grid-cols-2">
          {field("en", "英文", "journey")}
          {field("group", "词群", "journey 相关")}
          <div className="sm:col-span-2">{field("cn", "中文释义", "n. 旅行；历程")}</div>
          {field("unit", "单元", "Unit 4")}
          {field("lesson", "课时", "Lesson 2")}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Btn onClick={() => setEdit(null)}>取消</Btn>
          <Btn v="pri" onClick={save} disabled={!edit?.w.en.trim() || !edit?.w.cn.trim()}>
            保存
          </Btn>
        </div>
      </Modal>
    </div>
  );
}
