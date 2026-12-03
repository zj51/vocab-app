import type { Study } from "../hooks/useStudy";
import { Btn, Modal } from "./ui";
import { cCn, cEn } from "../lib/utils";

export function ReportModal({ study }: { study: Study }) {
  const r = study.report;
  return (
    <Modal
      open={!!r}
      onClose={study.closeReport}
      title={r?.type === "chal" ? "⏱ 60 秒挑战结束" : "📝 小测成绩单"}
    >
      {r?.type === "chal" && (
        <>
          <div className="text-center text-5xl font-bold text-pri">{r.score} 分</div>
          <p className="mt-3 text-center text-sm text-muted">
            答题 {r.n} · 答对 {r.ok} · 正确率 {r.n ? Math.round((r.ok / r.n) * 100) : 0}% · 最高连击 {r.maxc}
          </p>
          <p className="my-3 text-center">{r.isNew ? "🏆 新纪录！" : `历史最高 ${r.best} 分`}</p>
        </>
      )}
      {r?.type === "quiz" && (
        <>
          <div className="text-center text-5xl font-bold text-pri">
            {r.good} / {r.n}
          </div>
          <p className="mt-2 text-center text-sm text-muted">正确率 {Math.round((r.good / r.n) * 100)}%</p>
          {r.bad.length ? (
            <>
              <div className="mb-2 mt-4 text-xs font-semibold text-muted">需要加强（{r.bad.length}）</div>
              <ul className="max-h-60 divide-y divide-line overflow-auto rounded-xl border border-line">
                {r.bad.map((v) => (
                  <li key={v.en} className="flex gap-3 px-3 py-2 text-sm">
                    <b className="w-28 shrink-0 truncate">{cEn(v.en)}</b>
                    <span className="min-w-0 flex-1 truncate text-muted">{cCn(v.cn)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="my-4 text-center">🎉 全部答对！</p>
          )}
        </>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={study.retryReport}>再来一次</Btn>
        <Btn v="pri" onClick={study.closeReport}>
          完成
        </Btn>
      </div>
    </Modal>
  );
}
