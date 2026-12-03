import { Btn, Sel } from "./ui";
import type { Study } from "../hooks/useStudy";
import type { Settings } from "../hooks/useSettings";
import { cn } from "../utils/cn";

export type Tab = "practice" | "stats" | "library" | "data";
export const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: "practice", icon: "✍️", label: "练习" },
  { id: "stats", icon: "📊", label: "统计" },
  { id: "library", icon: "📚", label: "词库" },
  { id: "data", icon: "💾", label: "数据" },
];

export function Header({
  study,
  settings,
  tab,
  setTab,
  openSettings,
}: {
  study: Study;
  settings: Settings;
  tab: Tab;
  setTab: (t: Tab) => void;
  openSettings: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-card/85 backdrop-blur">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xl">📘</span>
          <h1 className="text-base font-bold text-pri sm:text-lg">专升本英语词汇特训</h1>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-xl bg-soft px-2 py-1">
            <span className="text-sm">👤</span>
            <Sel
              className="max-w-[110px] border-0 bg-transparent px-1 py-0.5"
              value={study.user}
              onChange={(e) => study.switchUser(e.target.value)}
            >
              {study.users.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </Sel>
            <Btn
              s="sm"
              v="ghost"
              className="!px-1.5"
              title="新增用户"
              onClick={() => {
                const n = prompt("请输入新使用者姓名/昵称：");
                if (n) study.addUser(n);
              }}
            >
              ＋
            </Btn>
            <Btn s="sm" v="ghost" className="!px-1.5" title="删除当前用户" onClick={study.delUser}>
              －
            </Btn>
          </div>
          <Btn s="sm" v="ghost" className="!text-base" title="设置" onClick={openSettings}>
            ⚙️
          </Btn>
          <Btn s="sm" v="ghost" className="!text-base" title="切换主题" onClick={settings.toggleTheme}>
            {settings.theme === "dark" ? "☀️" : "🌙"}
          </Btn>
        </div>
      </div>
      <nav className="mx-auto hidden max-w-3xl gap-1 px-3 pb-2 md:flex">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium transition",
              tab === t.id ? "bg-pri text-onpri" : "text-muted hover:bg-soft hover:text-ink"
            )}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </nav>
    </header>
  );
}

export function BottomNav({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {TABS.map((t) => (
        <button
          key={t.id}
          onClick={() => setTab(t.id)}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-0.5 py-2 text-[11px] font-medium",
            tab === t.id ? "text-pri" : "text-muted"
          )}
        >
          <span className="text-lg leading-none">{t.icon}</span>
          {t.label}
        </button>
      ))}
    </nav>
  );
}
