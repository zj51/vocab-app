import { useEffect, useState } from "react";
import { ld, sv } from "../lib/utils";
import { SFX_DEF, sfxCfg, type Sfx } from "../lib/sound";
import { VOICE_DEF, voiceCfg, type VoiceCfg } from "../lib/speech";
import { ANSWER_FEEDBACK_DEFAULT, parseAnswerFeedback } from "../lib/answerFeedback.js";
import type { AnswerFeedbackSettings } from "../types";

export type KeyAct = "next" | "prev" | "speak" | "answer" | "fs";
export const KEY_DEF: Record<KeyAct, string> = {
  next: "ArrowRight",
  prev: "ArrowLeft",
  speak: "P",
  answer: "Alt+A",
  fs: "Alt+F",
};
export const KEY_NAME: Record<KeyAct, string> = {
  next: "下一题",
  prev: "上一题",
  speak: "朗读单词",
  answer: "查看答案",
  fs: "全屏 / 退出全屏",
};

export function useSettings() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const t = localStorage.getItem("zsb_theme");
    if (t === "dark" || t === "light") return t;
    return matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light";
  });
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("zsb_theme", theme);
  }, [theme]);

  const [sfx, setSfxS] = useState<Sfx>(() => ({ ...SFX_DEF, ...ld("zsb_sfx", {}) }));
  Object.assign(sfxCfg, sfx);
  useEffect(() => sv("zsb_sfx", sfx), [sfx]);
  const setSfx = (p: Partial<Sfx>) => setSfxS((s) => ({ ...s, ...p }));

  const [voice, setVoiceS] = useState<VoiceCfg>(() => ({ ...VOICE_DEF, ...ld("zsb_voice", {}) }));
  Object.assign(voiceCfg, voice);
  useEffect(() => sv("zsb_voice", voice), [voice]);
  const setVoice = (p: Partial<VoiceCfg>) => setVoiceS((s) => ({ ...s, ...p }));

  const [keys, setKeysS] = useState<Record<KeyAct, string>>(() => ({ ...KEY_DEF, ...ld("zsb_keys", {}) }));
  useEffect(() => sv("zsb_keys", keys), [keys]);

  const [hideTags, setHideTags] = useState(() => localStorage.getItem("zsb_hidetags") === "1");
  useEffect(() => localStorage.setItem("zsb_hidetags", hideTags ? "1" : "0"), [hideTags]);

  const [fsz, setFsz] = useState<number>(() => ld("zsb_fsz", 2));
  useEffect(() => sv("zsb_fsz", fsz), [fsz]);

  const [answerFeedback, setAnswerFeedback] = useState<AnswerFeedbackSettings>(() =>
    parseAnswerFeedback(ld<unknown>("zsb_answer_feedback", ANSWER_FEEDBACK_DEFAULT))
  );
  useEffect(() => sv("zsb_answer_feedback", answerFeedback), [answerFeedback]);
  const updateAnswerFeedback = (p: Partial<AnswerFeedbackSettings>) =>
    setAnswerFeedback((current) => parseAnswerFeedback({ ...current, ...p }));

  return {
    theme,
    toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
    sfx,
    setSfx,
    voice,
    setVoice,
    keys,
    setKeys: setKeysS,
    hideTags,
    toggleTags: () => setHideTags((h) => !h),
    fsz,
    changeFsz: (d: number) => setFsz((f) => Math.max(1.2, Math.min(4, +(f + d).toFixed(2)))),
    answerFeedback,
    updateAnswerFeedback,
  };
}

export type Settings = ReturnType<typeof useSettings>;
