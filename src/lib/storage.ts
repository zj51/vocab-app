import type { UserData, Word } from "../types";
import { DEFAULT_VOCAB } from "../data/defaultVocab";
import { ld, sv, wk } from "./utils";
import { removeResumeState } from "./resume.js";

/** 沿用原版 localStorage 键名，旧数据可直接读取 */
export function loadUser(u: string): UserData {
  const v0 = ld<Word[] | null>("zsb_vocab_" + u, null);
  const vocab: Word[] = Array.isArray(v0) ? v0 : DEFAULT_VOCAB.map((x) => ({ ...x }));
  vocab.forEach((v) => {
    if (!v.group) v.group = "默认词群";
    if (!v.unit) v.unit = "";
    if (!v.lesson) v.lesson = "";
  });
  return {
    vocab,
    wrong: ld<string[]>("zsb_wrong_" + u, []).map(wk),
    stats: ld("zsb_stats_" + u, {}),
    prog: ld("zsb_prog_" + u, {}),
    log: ld("zsb_log_" + u, {}),
    stars: ld<string[]>("zsb_star_" + u, []).map(wk),
    opt: {
      autoSpeak: ld("zsb_autospeak_" + u, true),
      rc: ld("zsb_respeak_correct_" + u, true),
      rw: ld("zsb_respeak_wrong_" + u, true),
      autoNext: ld("zsb_autonext_" + u, true),
      goal: ld("zsb_goal_" + u, 30),
    },
  };
}

const last: Record<string, unknown> = {};
function put(k: string, v: unknown) {
  if (last[k] === v) return;
  last[k] = v;
  sv(k, v);
}

export function saveUser(u: string, d: UserData) {
  put("zsb_vocab_" + u, d.vocab);
  put("zsb_star_" + u, d.stars);
  put("zsb_wrong_" + u, d.wrong);
  put("zsb_stats_" + u, d.stats);
  put("zsb_prog_" + u, d.prog);
  put("zsb_log_" + u, d.log);
  put("zsb_autospeak_" + u, d.opt.autoSpeak);
  put("zsb_respeak_correct_" + u, d.opt.rc);
  put("zsb_respeak_wrong_" + u, d.opt.rw);
  put("zsb_autonext_" + u, d.opt.autoNext);
  put("zsb_goal_" + u, d.opt.goal);
}

export function removeUserData(u: string) {
  ["vocab", "star", "wrong", "stats", "prog", "log", "autospeak", "respeak_correct", "respeak_wrong", "autonext", "goal"].forEach(
    (k) => {
      localStorage.removeItem(`zsb_${k}_${u}`);
      delete last[`zsb_${k}_${u}`];
    }
  );
  removeResumeState(u);
}
