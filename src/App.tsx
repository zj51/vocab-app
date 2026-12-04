import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "./hooks/useSettings";
import { useStudy } from "./hooks/useStudy";
import { BottomNav, Header, type Tab } from "./components/Header";
import { PracticeView } from "./components/PracticeView";
import { StatsView } from "./components/StatsView";
import { LibraryView } from "./components/LibraryView";
import { DataView } from "./components/DataView";
import { SettingsModal } from "./components/SettingsModal";
import { ReportModal } from "./components/ReportModal";
import { Btn } from "./components/ui";
import { combo } from "./lib/keys";
import { copyBackup, exportBackup } from "./lib/io";
import { SPEECH_SILENT_EVENT } from "./lib/speech";

export default function App() {
  const [tab, setTab] = useState<Tab>("practice");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fs, setFs] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const toastT = useRef(0);
  const [bk, setBk] = useState<number | null>(null);

  const notify = useCallback((m: string) => {
    setToastMsg(m);
    clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToastMsg(""), 2600);
  }, []);

  const settings = useSettings();
  const study = useStudy(notify, settings.answerFeedback);

  useEffect(() => {
    const onSilent = () => notify("朗读无声：设置 → 朗读里换成本地语音，或改用 Edge 打开");
    window.addEventListener(SPEECH_SILENT_EVENT, onSilent);
    return () => window.removeEventListener(SPEECH_SILENT_EVENT, onSilent);
  }, [notify]);

  const fsR = useRef(false);
  fsR.current = fs;
  const toggleFS = useCallback(() => {
    const n = !fsR.current;
    fsR.current = n;
    setFs(n);
    document.body.classList.toggle("fs-lock", n);
    try {
      if (n && !document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => {});
      else if (!n && document.fullscreenElement) void document.exitFullscreen?.();
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const h = () => {
      if (!document.fullscreenElement && fsR.current) toggleFS();
    };
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, [toggleFS]);

  useEffect(() => {
    if ("speechSynthesis" in window) speechSynthesis.getVoices();
  }, []);

  /* 备份提醒 */
  const logCount = Object.keys(study.data.log).length;
  useEffect(() => {
    if (!localStorage.getItem("zsb_firstuse")) localStorage.setItem("zsb_firstuse", String(Date.now()));
    const last = +(localStorage.getItem("zsb_lastbackup") || 0) || +(localStorage.getItem("zsb_firstuse") || Date.now());
    const days = Math.floor((Date.now() - last) / 864e5);
    const snooze = +(localStorage.getItem("zsb_bksnooze") || 0);
    setBk(days >= 5 && Date.now() > snooze && logCount > 0 ? days : null);
  }, [study.user, logCount]);

  /* 全局快捷键 */
  const ctx = useRef({ study, settings, settingsOpen, tab, toggleFS });
  ctx.current = { study, settings, settingsOpen, tab, toggleFS };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const { study: s, settings: st, settingsOpen: so, tab: tb, toggleFS: tf } = ctx.current;
      if (s.report) {
        if (e.key === "Escape") s.closeReport();
        return;
      }
      if (e.key === "Escape") {
        if (so) setSettingsOpen(false);
        else if (fsR.current) tf();
        return;
      }
      if (so || tb !== "practice") return;
      const c = combo(e);
      if (!c) return;
      const t = e.target as HTMLElement;
      const inField = /INPUT|TEXTAREA|SELECT/.test(t.tagName);
      if (inField && !/Ctrl|Alt|Meta/.test(c)) return;
      if (t.tagName === "BUTTON" && (c === "Enter" || c === "Space")) return;
      const mode = s.f.mode;
      if (!inField) {
        if (mode === "CHOICE" && /^[1-4]$/.test(c)) {
          if (s.q.choices[+c - 1] !== undefined) s.pick(+c - 1);
          return;
        }
        if (mode === "CARD" && s.cur) {
          if (!s.q.revealed && (c === "Space" || c === "Enter")) {
            e.preventDefault();
            s.flip();
            return;
          }
          if (s.q.revealed && !s.q.answered && (c === "1" || c === "2")) {
            s.judge(c === "2", c === "1");
            return;
          }
        }
        if (c === "Enter" && s.q.answered) {
          s.enterNext();
          return;
        }
      }
      const act = (Object.keys(st.keys) as (keyof typeof st.keys)[]).find((a) => st.keys[a] === c);
      if (act) {
        e.preventDefault();
        ({ next: s.next, prev: s.prev, speak: s.speakCurrent, answer: s.showAnswer, fs: tf })[act]();
      }
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, []);

  const bkSnooze = () => {
    localStorage.setItem("zsb_bksnooze", String(Date.now() + 3 * 864e5));
    setBk(null);
  };

  return (
    <div className="min-h-screen bg-bg text-ink">
      {bk !== null && (
        <div className="border-b border-bad/30 bg-badbg">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm text-bad">
            <span>💾 已经 {bk} 天没有备份学习数据了，清缓存或换设备会丢失。</span>
            <div className="flex gap-1.5">
              <Btn
                s="sm"
                v="pri"
                onClick={() => {
                  exportBackup(study.data, study.user);
                  setBk(null);
                }}
              >
                立即备份
              </Btn>
              <Btn
                s="sm"
                onClick={async () => {
                  await copyBackup(study.data, notify);
                  setBk(null);
                }}
              >
                复制文本
              </Btn>
              <Btn s="sm" onClick={bkSnooze}>
                3 天后提醒
              </Btn>
            </div>
          </div>
        </div>
      )}

      <Header study={study} settings={settings} tab={tab} setTab={setTab} openSettings={() => setSettingsOpen(true)} />

      <main className="mx-auto max-w-3xl px-3 pb-24 pt-3 md:pb-10">
        {tab === "practice" && (
          <PracticeView
            study={study}
            settings={settings}
            fs={fs}
            toggleFS={toggleFS}
            openSettings={() => setSettingsOpen(true)}
            goData={() => setTab("data")}
          />
        )}
        {tab === "stats" && <StatsView study={study} goPractice={() => setTab("practice")} />}
        {tab === "library" && <LibraryView study={study} />}
        {tab === "data" && <DataView study={study} notify={notify} />}
      </main>

      <BottomNav tab={tab} setTab={setTab} />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        study={study}
        settings={settings}
        notify={notify}
      />
      <ReportModal study={study} />

      {toastMsg && (
        <div className="anim-slide pointer-events-none fixed inset-x-0 bottom-20 z-[20000] flex justify-center px-4 md:bottom-8">
          <div className="max-w-md rounded-xl bg-ink px-4 py-2.5 text-sm text-bg shadow-xl">{toastMsg}</div>
        </div>
      )}
    </div>
  );
}
