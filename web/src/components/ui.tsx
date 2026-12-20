import type { ReactNode } from "react";
import type { Decision, Reason } from "@/lib/api";
import { tone } from "@/lib/format";

type Tone = "ok" | "warn" | "bad" | "neutral" | "brand";

const TONE: Record<Tone, string> = {
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  neutral: "bg-raised text-fg-2",
  brand: "bg-brand-soft text-brand",
};
const DOT: Record<Tone, string> = { ok: "bg-ok", warn: "bg-warn", bad: "bg-bad", neutral: "bg-fg-2", brand: "bg-brand" };

/** Figma: Status Pill */
export function Pill({ tone: t = "neutral", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full py-[3px] pl-2 pr-2.5 text-[11px] font-medium uppercase leading-4 tracking-[0.06em] ${TONE[t]} ${className}`}>
      <span className={`size-1.5 rounded-full ${DOT[t]}`} />
      {children}
    </span>
  );
}

export const DecisionPill = ({ d }: { d: Decision }) => <Pill tone={tone[d]}>{d}</Pill>;

/** Figma: KPI Card */
export function Kpi({ label, value, context, accent }: { label: string; value: ReactNode; context?: ReactNode; accent?: Tone }) {
  const color = accent === "bad" ? "text-bad" : accent === "ok" ? "text-ok" : accent === "warn" ? "text-warn" : "text-fg";
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-[10px] border border-line bg-surface px-4 py-3.5">
      <span className="label truncate">{label}</span>
      <span className={`tabular truncate font-mono text-[26px] font-medium leading-8 tracking-[-0.02em] ${color}`}>{value}</span>
      {context && <span className="truncate text-[13px] leading-5 text-fg-2">{context}</span>}
    </div>
  );
}

export function Panel({ title, right, children, className = "", bodyClass = "p-4" }:
  { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={`flex min-w-0 flex-col overflow-hidden rounded-[14px] border border-line bg-surface ${className}`}>
      {(title || right) && (
        <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-3.5">
          <h2 className="text-[15px] font-medium leading-[22px]">{title}</h2>
          {right}
        </header>
      )}
      <div className={`min-h-0 flex-1 ${bodyClass}`}>{children}</div>
    </section>
  );
}

const BTN = {
  primary: "bg-brand text-fg hover:bg-[#6a48ff]",
  secondary: "border border-line-strong/60 bg-raised text-fg hover:bg-hover",
  danger: "border border-bad/60 bg-bad-soft text-bad hover:bg-[#4a1621]",
};
/** Figma: Button */
export function Button({ variant = "secondary", className = "", ...p }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BTN }) {
  return (
    <button {...p} className={`inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-[13px] font-medium leading-5 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${BTN[variant]} ${className}`} />
  );
}

export function RiskBar({ value, d, width = 96 }: { value: number; d: Decision; width?: number }) {
  const c = d === "block" ? "bg-bad" : d === "review" ? "bg-warn" : "bg-ok";
  return (
    <span className="inline-flex items-center gap-2">
      <span className="h-1.5 overflow-hidden rounded-full bg-raised" style={{ width }}>
        <span className={`block h-full rounded-full ${c}`} style={{ width: `${Math.max(3, value * 100)}%` }} />
      </span>
    </span>
  );
}

/** Figma: Reason Row */
export function ReasonRow({ r, max }: { r: Reason; max: number }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[13px] leading-5 text-fg">{r.text}</span>
        <span className="tabular shrink-0 font-mono text-xs leading-[18px] text-bad">+{r.impact.toFixed(2)}</span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-raised">
        <div className="h-full rounded-full bg-bad" style={{ width: `${Math.min(100, (r.impact / max) * 100)}%` }} />
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] font-semibold leading-[34px] tracking-[-0.02em]">{title}</h1>
        <p className="text-[13px] leading-5 text-fg-2">{subtitle}</p>
      </div>
      {right && <div className="flex flex-wrap items-center gap-3">{right}</div>}
    </div>
  );
}

export function Offline({ what = "the Argus API" }: { what?: string }) {
  return (
    <div className="rounded-[14px] border border-warn/40 bg-warn-soft px-4 py-3 text-[13px] text-warn">
      Can&apos;t reach {what}. Start it with <code className="font-mono">uvicorn api.main:app --port 8000</code>, then this page reconnects on its own.
    </div>
  );
}
