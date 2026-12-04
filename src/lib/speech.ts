export interface VoiceCfg {
  accent: "en-US" | "en-GB";
  rate: number;
}
export const VOICE_DEF: VoiceCfg = { accent: "en-US", rate: 0.9 };
export const voiceCfg: VoiceCfg = { ...VOICE_DEF };

const SS: SpeechSynthesis | null =
  typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;

const norm = (l: string) => (l || "").replace("_", "-").toLowerCase();

let voices: SpeechSynthesisVoice[] = [];
let gen = 0;
let timer: number | undefined;

/** Chrome 的语音列表是异步填充的，首帧 getVoices() 往往为空 */
function refresh() {
  if (!SS) return;
  const v = SS.getVoices();
  if (v && v.length) voices = v;
}

if (SS) {
  refresh();
  SS.addEventListener?.("voiceschanged", refresh);
  // Chrome 要求页面先有用户手势，否则自动朗读会被静默拦截
  const unlock = () => {
    try {
      SS.resume();
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      SS.speak(u);
    } catch {
      /* ignore */
    }
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
}

export function speechSupported(): boolean {
  return !!SS;
}

export function englishVoices(): SpeechSynthesisVoice[] {
  refresh();
  return voices.filter((v) => norm(v.lang).startsWith("en"));
}

export function hasEnglishVoice(): boolean {
  return englishVoices().length > 0;
}

function pickVoice(): SpeechSynthesisVoice | null {
  refresh();
  const exact = voices.find((v) => norm(v.lang) === norm(voiceCfg.accent));
  if (exact) return exact;
  const loose = voices.find((v) => norm(v.lang).startsWith(voiceCfg.accent.slice(0, 2)));
  return loose || voices[0] || null;
}

function buildUtter(text: string, onStart?: () => void): SpeechSynthesisUtterance {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voiceCfg.accent;
  u.rate = voiceCfg.rate;
  const v = pickVoice();
  if (v) u.voice = v;
  if (onStart) u.onstart = onStart;
  return u;
}

export function speak(t: string) {
  if (!SS || !t) return;
  const text = t.replace(/\(.*?\)/g, "").trim();
  if (!text) return;

  gen += 1;
  const myGen = gen;
  window.clearTimeout(timer);

  try {
    // Chrome 有时会卡在 paused 状态，导致后续朗读全部静默
    if (SS.paused) SS.resume();
    SS.cancel();
  } catch {
    /* ignore */
  }

  // cancel() 之后必须留出间隔，否则 Chrome 会把紧接着的 utterance 吞掉
  timer = window.setTimeout(() => {
    if (myGen !== gen) return;
    let started = false;
    try {
      SS.speak(buildUtter(text, () => (started = true)));
    } catch {
      return;
    }
    // Chrome 偶发静默失败：迟迟不开始就补一次
    window.setTimeout(() => {
      if (myGen !== gen || started || SS.speaking) return;
      try {
        SS.speak(buildUtter(text));
      } catch {
        /* ignore */
      }
    }, 600);
  }, 180);
}

/** 页面长时间停留后 Chrome 的队列会卡死，切回前台时重置一下 */
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (!SS || document.visibilityState !== "visible") return;
    try {
      if (!SS.speaking && !SS.pending) SS.resume();
    } catch {
      /* ignore */
    }
  });
}
