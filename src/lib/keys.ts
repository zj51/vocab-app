export function combo(e: KeyboardEvent): string {
  if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) return "";
  const k = /^Key[A-Z]$/.test(e.code)
    ? e.code[3]
    : /^Digit\d$/.test(e.code)
      ? e.code[5]
      : e.key === " "
        ? "Space"
        : e.key.length === 1
          ? e.key.toUpperCase()
          : e.key;
  return [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.metaKey && "Meta", e.shiftKey && "Shift", k].filter(Boolean).join("+");
}

export const pretty = (c: string) =>
  (c || "").replace("ArrowRight", "→").replace("ArrowLeft", "←").replace("ArrowUp", "↑").replace("ArrowDown", "↓").replace("Space", "空格");
