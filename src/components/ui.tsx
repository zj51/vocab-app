import type { ButtonHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { cn } from "../utils/cn";

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  v?: "default" | "pri" | "danger" | "ghost" | "soft";
  s?: "sm" | "md" | "lg";
  on?: boolean;
};

export function Btn({ v = "default", s = "md", on, className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-xl border font-medium transition active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none select-none cursor-pointer",
        s === "sm" && "px-2.5 py-1 text-xs",
        s === "md" && "px-3.5 py-2 text-sm",
        s === "lg" && "px-5 py-3 text-base",
        v === "default" && "border-line bg-card text-ink hover:bg-soft",
        v === "soft" && "border-transparent bg-soft text-pri hover:brightness-95",
        v === "ghost" && "border-transparent bg-transparent text-muted hover:bg-soft hover:text-ink",
        v === "pri" && "border-pri bg-pri text-onpri hover:bg-prih shadow-sm",
        v === "danger" && "border-bad/40 bg-badbg text-bad hover:brightness-95",
        on && "!border-pri !bg-pri !text-onpri",
        className
      )}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("rounded-2xl border border-line bg-card p-4 shadow-sm sm:p-5", className)}>{children}</section>;
}

export function Sel({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...p}
      className={cn(
        "rounded-lg border border-line bg-card px-2.5 py-1.5 text-sm text-ink outline-none focus:border-pri max-w-full",
        className
      )}
    />
  );
}

export const inputCls =
  "w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink outline-none transition focus:border-pri focus:ring-2 focus:ring-pri/20";

export function Check({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-ink">
      <input type="checkbox" className="h-4 w-4 accent-[var(--pri)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[10000] flex items-start justify-center overflow-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={cn("anim-pop my-auto w-full rounded-2xl border border-line bg-card p-5 shadow-2xl", wide ? "max-w-2xl" : "max-w-lg")}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <b className="text-lg text-pri">{title}</b>
          <Btn s="sm" v="ghost" onClick={onClose}>
            ✕ 关闭
          </Btn>
        </div>
        {children}
      </div>
    </div>
  );
}

export function SecTitle({ children }: { children: ReactNode }) {
  return <div className="mb-2 mt-5 text-xs font-semibold tracking-wide text-muted first:mt-0">{children}</div>;
}

export function Dots({ box }: { box: number | null }) {
  if (box === null) return <span className="rounded-full bg-soft px-2 py-0.5 text-[11px] text-pri">新词</span>;
  return (
    <span className="inline-flex items-center gap-0.5" title={`熟练度 ${box}/6`}>
      {Array.from({ length: 6 }, (_, i) => (
        <i key={i} className={`h-1.5 w-1.5 rounded-full ${i < box ? "bg-ok" : "bg-line"}`} />
      ))}
    </span>
  );
}
