export interface VoiceCfg {
  accent: "en-US" | "en-GB";
  rate: number;
}
export const VOICE_DEF: VoiceCfg = { accent: "en-US", rate: 0.9 };
export const voiceCfg: VoiceCfg = { ...VOICE_DEF };

export function speak(t: string) {
  if (!("speechSynthesis" in window) || !t) return;
  speechSynthesis.cancel();
  setTimeout(() => {
    const u = new SpeechSynthesisUtterance(t.replace(/\(.*?\)/g, ""));
    u.lang = voiceCfg.accent;
    u.rate = voiceCfg.rate;
    const v = speechSynthesis.getVoices().find((x) => x.lang.replace("_", "-") === voiceCfg.accent);
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }, 50);
}
