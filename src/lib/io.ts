import type { UserData, Word } from "../types";
import { backupObj } from "./derive";
import { cCn, cEn, download, wk } from "./utils";

export const markBackup = () => localStorage.setItem("zsb_lastbackup", String(Date.now()));

export function exportBackup(d: UserData, user: string) {
  download(`英语词库备份_${user}.json`, JSON.stringify(backupObj(d), null, 2), "application/json");
  markBackup();
}

export async function copyBackup(d: UserData, notify: (m: string) => void) {
  const t = JSON.stringify(backupObj(d));
  try {
    await navigator.clipboard.writeText(t);
    markBackup();
    notify("📋 备份文本已复制！在另一台设备「数据」页的文本框里粘贴并恢复即可");
  } catch {
    prompt("请手动全选复制：", t);
  }
}

export function exportWrong(d: UserData, user: string, notify: (m: string) => void) {
  const rows = d.vocab.filter((v) => d.wrong.includes(wk(v.en)));
  if (!rows.length) return notify("错题本是空的 👍");
  download(`错题本_${user}.txt`, rows.map((v) => `${cEn(v.en)}\t${cCn(v.cn)}`).join("\n"), "text/plain");
}

export function exportWords(rows: Word[], user: string, notify: (m: string) => void) {
  if (!rows.length) return notify("当前范围没有单词");
  download(`词表_${user}.txt`, rows.map((v) => `${cEn(v.en)}\t${cCn(v.cn)}`).join("\n"), "text/plain");
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function printSheet(rows: Word[], title: string, notify: (m: string) => void) {
  if (!rows.length) return notify("当前范围没有单词");
  const w = window.open("", "_blank");
  if (!w) return notify("请允许浏览器弹出窗口后再试");
  const body = rows.map((v, i) => `<tr><td>${i + 1}</td><td>${esc(cCn(v.cn))}</td><td class="b"></td></tr>`).join("");
  w.document.write(
    `<!DOCTYPE html><meta charset="utf-8"><title>默写本</title><style>body{font:14px sans-serif;padding:20px}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #888;padding:9px 6px}td:first-child{width:34px}.b{width:36%}.ans{page-break-before:always;line-height:2.2}</style><h2>英语词汇默写本 · ${esc(title)}　姓名：______　得分：____ / ${rows.length}</h2><table>${body}</table><div class="ans"><h3>参考答案</h3>${rows
      .map((v, i) => `${i + 1}. ${esc(cEn(v.en))}`)
      .join("　")}</div><script>onload=function(){print()}<\/script>`
  );
  w.document.close();
}
