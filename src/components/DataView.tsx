import { useRef, useState } from "react";
import type { Study } from "../hooks/useStudy";
import { Btn, Card, inputCls } from "./ui";
import { copyBackup, exportBackup, exportWords, exportWrong, printSheet } from "../lib/io";
import { parseText } from "../lib/utils";

export function DataView({ study, notify }: { study: Study; notify: (m: string) => void }) {
  const { data, user } = study;
  const [text, setText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const last = +(localStorage.getItem("zsb_lastbackup") || 0);

  function addFromText(t: string) {
    t = t.trim();
    if (!t) return;
    if (t[0] === "{") {
      try {
        if (study.restore(JSON.parse(t))) setText("");
        else notify("备份文本格式不正确");
      } catch {
        notify("备份文本格式不正确");
      }
      return;
    }
    const ws = parseText(t, data.vocab);
    if (ws.length) {
      study.addWords(ws);
      setText("");
      notify(`✅ 成功添加 ${ws.length} 个单词`);
    } else notify("未能匹配到新单词（可能已存在），请检查文本格式");
  }

  function importFile() {
    const f = fileRef.current?.files?.[0];
    if (!f) return notify("请先选择文件");
    const r = new FileReader();
    r.onload = (e) => {
      const c = String(e.target?.result || "");
      if (f.name.endsWith(".json")) {
        try {
          if (!study.restore(JSON.parse(c))) notify("不是有效的备份文件");
        } catch {
          notify("解析 JSON 失败，请确认是本页面导出的备份文件");
        }
      } else addFromText(c);
      if (fileRef.current) fileRef.current.value = "";
    };
    r.readAsText(f, "UTF-8");
  }

  return (
    <div className="space-y-3">
      <Card>
        <b className="text-sm">💾 备份与恢复</b>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          学习数据只保存在本浏览器里，清缓存或换设备会丢失，建议每周备份一次。
          {last ? `上次备份：${new Date(last).toLocaleString()}` : "你还没有备份过。"}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn v="pri" onClick={() => exportBackup(data, user)}>
            ⬇️ 下载备份文件
          </Btn>
          <Btn onClick={() => copyBackup(data, notify)}>📋 复制备份文本</Btn>
        </div>
      </Card>

      <Card>
        <b className="text-sm">📥 导入词库 / 恢复备份</b>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input ref={fileRef} type="file" accept=".txt,.json" className="max-w-full text-sm text-muted" />
          <Btn v="pri" s="sm" onClick={importFile}>
            导入文件
          </Btn>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          或直接粘贴 TXT（支持 Unit / Lesson / 词群 标题行），也可以粘贴「备份文本」来恢复：
        </p>
        <textarea
          className={inputCls + " mt-2 h-32 resize-y font-mono"}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Unit 4\nLesson 2\njourney 相关\njourney n. 旅行；历程\ntour n. 旅行，观光"}
        />
        <div className="mt-2 flex justify-end">
          <Btn v="pri" onClick={() => addFromText(text)} disabled={!text.trim()}>
            追加到词库 / 恢复
          </Btn>
        </div>
      </Card>

      <Card>
        <b className="text-sm">📤 导出与打印</b>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn onClick={() => exportWrong(data, user, notify)}>导出错题 TXT</Btn>
          <Btn onClick={() => exportWords(study.scoped(), user, notify)}>导出当前范围 TXT</Btn>
          <Btn
            onClick={() => printSheet(study.scoped(), study.f.unit === "ALL" ? "全部" : study.f.unit, notify)}
          >
            🖨️ 打印默写本
          </Btn>
        </div>
        <p className="mt-2 text-xs text-muted">「当前范围」取决于练习页选择的单元 / 课时 / 词群。</p>
      </Card>

      <Card className="border-bad/30">
        <b className="text-sm text-bad">⚠️ 危险操作</b>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn v="danger" onClick={study.resetDefault}>
            恢复默认词库
          </Btn>
          <Btn v="danger" onClick={study.clearAll}>
            清空词库与记录
          </Btn>
        </div>
      </Card>
    </div>
  );
}
