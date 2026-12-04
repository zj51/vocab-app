import { useEffect, useState } from "react";
import type { Study } from "../hooks/useStudy";
import { KEY_DEF, KEY_NAME, type KeyAct, type Settings } from "../hooks/useSettings";
import { Btn, Check, Modal, SecTitle, Sel } from "./ui";
import { SND_NAME, playSnd, type SndKind } from "../lib/sound";
import { currentVoice, speak, speechSupported } from "../lib/speech";
import { combo, pretty } from "../lib/keys";

const SND_LABEL: [SndKind, string][] = [
  ["correct", "答对"],
  ["wrong", "答错"],
  ["done", "达标/完成"],
];

export function SettingsModal({
  open,
  onClose,
  study,
  settings,
  notify,
}: {
  open: boolean;
  onClose: () => void;
  study: Study;
  settings: Settings;
  notify: (m: string) => void;
}) {
  const [cap, setCap] = useState<KeyAct | null>(null);
  const { opt } = study.data;
  const { sfx, voice, keys, answerFeedback } = settings;

  useEffect(() => {
    if (!cap) return;
    const h = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") return setCap(null);
      let nk = { ...keys };
      if (e.key === "Backspace" || e.key === "Delete") nk[cap] = "";
      else {
        const c = combo(e);
        if (!c) return;
        if (/^(Enter|Escape|[1-4])$/.test(c)) return notify("该按键为固定快捷键，请换一个");
        (Object.keys(nk) as KeyAct[]).forEach((a) => {
          if (nk[a] === c) nk[a] = "";
        });
        nk[cap] = c;
      }
      settings.setKeys(nk);
      setCap(null);
    };
    window.addEventListener("keydown", h, true);
    return () => window.removeEventListener("keydown", h, true);
  }, [cap, keys, settings, notify]);

  return (
    <Modal open={open} onClose={() => { setCap(null); onClose(); }} title="⚙️ 设置" wide>
      <SecTitle>答题行为</SecTitle>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Check checked={opt.autoNext} onChange={(v) => study.updateOpt({ autoNext: v })}>
          ⏭ 答对自动下一题
        </Check>
        <Check checked={opt.autoSpeak} onChange={(v) => study.updateOpt({ autoSpeak: v })}>
          🔊 切题朗读
        </Check>
        <Check checked={opt.rc} onChange={(v) => study.updateOpt({ rc: v })}>
          ✅ 答对朗读
        </Check>
        <Check checked={opt.rw} onChange={(v) => study.updateOpt({ rw: v })}>
          ❌ 答错朗读
        </Check>
      </div>
      <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex items-center gap-2">
          答对后答案显示
          <Sel
            value={answerFeedback.correctSeconds}
            onChange={(e) => settings.updateAnswerFeedback({ correctSeconds: +e.target.value })}
          >
            {Array.from({ length: 10 }, (_, i) => i + 1).map((seconds) => (
              <option key={seconds} value={seconds}>
                {seconds} 秒
              </option>
            ))}
          </Sel>
        </label>
        <label className="flex items-center gap-2">
          答错后答案显示
          <Sel
            value={answerFeedback.wrongSeconds}
            onChange={(e) => settings.updateAnswerFeedback({ wrongSeconds: +e.target.value })}
          >
            {Array.from({ length: 10 }, (_, i) => i + 1).map((seconds) => (
              <option key={seconds} value={seconds}>
                {seconds} 秒
              </option>
            ))}
          </Sel>
        </label>
        <label className="flex items-center gap-2">
          答对后回车
          <Sel
            value={answerFeedback.correctEnterCount}
            onChange={(e) => settings.updateAnswerFeedback({ correctEnterCount: e.target.value === "2" ? 2 : 1 })}
          >
            <option value={1}>按 1 次进入下一题</option>
            <option value={2}>按 2 次进入下一题</option>
          </Sel>
        </label>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        每日目标
        <input
          type="number"
          min={1}
          className="w-24 rounded-lg border border-line bg-card px-2 py-1 text-sm outline-none focus:border-pri"
          value={opt.goal}
          onChange={(e) => {
            const n = parseInt(e.target.value);
            if (n > 0) study.updateOpt({ goal: n });
          }}
        />
        题
      </label>

      <SecTitle>朗读</SecTitle>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">
          口音
          <Sel value={voice.accent} onChange={(e) => settings.setVoice({ accent: e.target.value as "en-US" | "en-GB" })}>
            <option value="en-US">🇺🇸 美音</option>
            <option value="en-GB">🇬🇧 英音</option>
          </Sel>
        </label>
        <label className="flex items-center gap-2">
          语速
          <input
            type="range"
            min={0.5}
            max={1.2}
            step={0.1}
            value={voice.rate}
            onChange={(e) => settings.setVoice({ rate: +e.target.value })}
            className="accent-[var(--pri)]"
          />
          <span className="w-8 tabular-nums text-muted">{voice.rate.toFixed(1)}</span>
        </label>
        <Btn s="sm" onClick={() => speak("accommodation")}>
          试听
        </Btn>
      </div>
      {(() => {
        if (!speechSupported())
          return (
            <p className="mt-2 text-xs leading-relaxed text-[var(--bad)]">
              当前浏览器不支持朗读接口，请换用 Chrome 或 Microsoft Edge。
            </p>
          );
        const v = currentVoice();
        if (!v)
          return (
            <p className="mt-2 text-xs leading-relaxed text-[var(--bad)]">
              未检测到任何语音。请在 Windows「设置 → 时间和语言 → 语音」里安装英语（美国）语音包。
            </p>
          );
        if (!v.local)
          return (
            <p className="mt-2 text-xs leading-relaxed text-[var(--bad)]">
              当前用的是在线语音「{v.name}」，国内直连不通，会完全没声音。装好英文语音包后这里会变成「本地系统语音」，或用 Microsoft Edge 打开也能正常朗读。
            </p>
          );
        return (
          <p className="mt-2 text-xs leading-relaxed text-muted">
            当前语音：{v.name}（本地系统语音 · {v.lang}），不需要联网。如果点「试听」没声音，先点一下页面空白处再试。
          </p>
        );
      })()}

      <SecTitle>提示音</SecTitle>
      <div className="space-y-2.5 text-sm">
        <div className="flex flex-wrap items-center gap-4">
          <Check checked={sfx.on} onChange={(v) => settings.setSfx({ on: v })}>
            🔔 开启提示音
          </Check>
          <label className="flex items-center gap-2">
            音量
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.1}
              value={sfx.vol}
              onChange={(e) => settings.setSfx({ vol: +e.target.value })}
              className="accent-[var(--pri)]"
            />
          </label>
        </div>
        {SND_LABEL.map(([k, l]) => (
          <div key={k} className="flex items-center gap-2">
            <span className="w-20 text-muted">{l}</span>
            <Sel
              value={sfx[k]}
              onChange={(e) => {
                settings.setSfx({ [k]: e.target.value });
                playSnd(k, e.target.value, true);
              }}
            >
              {Object.entries(SND_NAME[k]).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
              <option value="off">🔇 关闭</option>
            </Sel>
            <Btn s="sm" onClick={() => playSnd(k, sfx[k], true)}>
              试听
            </Btn>
          </div>
        ))}
      </div>

      <SecTitle>快捷键（点击按钮后按下新按键，Backspace 清除）</SecTitle>
      <div className="space-y-1.5">
        {(Object.keys(KEY_NAME) as KeyAct[]).map((a) => (
          <div key={a} className="flex items-center justify-between text-sm">
            <span>{KEY_NAME[a]}</span>
            <Btn s="sm" className="min-w-32 font-mono" on={cap === a} onClick={() => setCap(a)}>
              {cap === a ? "按下新按键…(Esc 取消)" : pretty(keys[a]) || "未设置"}
            </Btn>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        固定按键：Enter 提交/下一题 · 选择题 1-4 · 闪卡 空格翻面、1/2 自评 · Esc 关闭/退出。在输入框内打字时，自定义快捷键需带 Ctrl / Alt 才会生效。
      </p>
      <Btn s="sm" className="mt-2" onClick={() => settings.setKeys({ ...KEY_DEF })}>
        恢复默认快捷键
      </Btn>

      <div className="mt-6 text-right">
        <Btn v="pri" onClick={() => { setCap(null); onClose(); }}>
          完成
        </Btn>
      </div>
    </Modal>
  );
}
