export type SndKind = "correct" | "wrong" | "done";
type Note = [number, number, number, OscillatorType?];

export const SND: Record<SndKind, Record<string, Note[]>> = {
  correct: {
    ding: [[880, 0, 0.12], [1320, 0.1, 0.25]],
    chime: [[1047, 0, 0.15], [1319, 0.12, 0.15], [1568, 0.24, 0.3]],
    pop: [[600, 0, 0.05], [900, 0.05, 0.1]],
    coin: [[988, 0, 0.08, "square"], [1319, 0.08, 0.35, "square"]],
  },
  wrong: {
    low: [[330, 0, 0.12], [220, 0.12, 0.25]],
    buzz: [[160, 0, 0.25, "sawtooth"]],
    tick: [[200, 0, 0.08, "square"]],
    wood: [[420, 0, 0.06, "triangle"], [300, 0.07, 0.1, "triangle"]],
  },
  done: {
    fan: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.4]],
    bell: [[1319, 0, 0.5], [1760, 0.15, 0.6]],
  },
};

export const SND_NAME: Record<SndKind, Record<string, string>> = {
  correct: { ding: "叮咚", chime: "清脆三连", pop: "气泡", coin: "金币" },
  wrong: { low: "低沉", buzz: "嗡鸣", tick: "短促", wood: "木鱼" },
  done: { fan: "号角", bell: "铃声" },
};

export interface Sfx {
  on: boolean;
  vol: number;
  correct: string;
  wrong: string;
  done: string;
}
export const SFX_DEF: Sfx = { on: true, vol: 0.5, correct: "ding", wrong: "low", done: "fan" };
export const sfxCfg: Sfx = { ...SFX_DEF };

let actx: AudioContext | null = null;

export function playSnd(kind: SndKind, name?: string, force = false) {
  const nm = name || sfxCfg[kind];
  if (!force && !sfxCfg.on) return;
  const notes = SND[kind][nm];
  if (!notes) return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    actx = actx || new AC();
    if (actx.state === "suspended") void actx.resume();
    const t0 = actx.currentTime;
    const ctx = actx;
    notes.forEach(([f, st, du, ty]) => {
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.type = ty || "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(sfxCfg.vol * 0.3, t0 + st);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + st + du);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0 + st);
      o.stop(t0 + st + du + 0.05);
    });
  } catch {
    /* audio unavailable */
  }
}
