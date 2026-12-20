"use client";

import { useState } from "react";
import { Zap } from "lucide-react";
import { postJSON, type Decision } from "@/lib/api";
import { Button, Panel, Pill } from "./ui";

/** Figma: Risk stream panel */
export function RiskStream({ risks, thresholds }: { risks: { risk: number; decision: Decision }[]; thresholds?: { review: number; block: number } }) {
  const W = 308, H = 120, n = 50;
  const data = risks.slice(-n);
  const bw = W / n - 2.1;
  // sqrt scale so the many tiny scores stay visible next to the rare high ones
  const y = (v: number) => Math.sqrt(Math.max(0, Math.min(1, v)));
  const counts = { approve: 0, review: 0, block: 0 };
  risks.forEach((r) => counts[r.decision]++);
  const tot = Math.max(1, risks.length);
  return (
    <Panel title="Risk stream" right={<span className="font-mono text-xs text-fg-3">last {data.length} payments</span>} bodyClass="px-4 pb-4 flex flex-col gap-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[120px] w-full" preserveAspectRatio="none">
        {data.map((r, i) => {
          const h = Math.max(2, y(r.risk) * (H - 4));
          const c = r.decision === "block" ? "#ff4d5e" : r.decision === "review" ? "#ffb020" : "#2c3847";
          return <rect key={i} x={i * (bw + 2.1)} y={H - h} width={bw} height={h} rx={1.5} fill={c} />;
        })}
        {thresholds && [["#ff4d5e", thresholds.block], ["#ffb020", thresholds.review]].map(([c, v]) => (
          <line key={String(c)} x1={0} x2={W} y1={H - y(Number(v)) * (H - 4)} y2={H - y(Number(v)) * (H - 4)} stroke={String(c)} strokeOpacity={0.7} strokeDasharray="4 4" />
        ))}
      </svg>
      <div className="flex flex-wrap gap-1.5">
        <Pill tone="ok">ok {((counts.approve / tot) * 100).toFixed(1)}%</Pill>
        <Pill tone="warn">review {((counts.review / tot) * 100).toFixed(1)}%</Pill>
        <Pill tone="bad">block {((counts.block / tot) * 100).toFixed(1)}%</Pill>
      </div>
    </Panel>
  );
}

const ATTACKS = [
  { type: "card_testing", name: "Card testing", desc: "Tiny tests, then big buys" },
  { type: "account_takeover", name: "Account takeover", desc: "New device → mule accounts" },
  { type: "app_scam", name: "Scam payment (APP)", desc: "Customer tricked into paying" },
  { type: "crypto_cashout", name: "Crypto cash-out", desc: "Unseen pattern: drift fires", novel: true },
];

/** Figma: Launch an attack panel */
export function AttackPanel() {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const launch = async (type: string, name: string) => {
    setBusy(type);
    try {
      await postJSON("/api/attack", { type, victims: 6 });
      setMsg(`${name} launched on 6 customers. Watch the feed.`);
    } catch (e) {
      setMsg(`Couldn't launch: ${(e as Error).message}`);
    } finally {
      setTimeout(() => setBusy(null), 5000);
    }
  };
  return (
    <Panel title={<span className="flex items-center gap-2"><Zap size={18} className="text-fg-2" />Launch an attack</span>} bodyClass="px-4 pb-4 flex flex-col gap-2.5">
      {ATTACKS.map((a) => (
        <div key={a.type} className={`flex items-center gap-3 rounded-[10px] bg-raised px-3 py-2 ${a.novel ? "border border-brand/60" : ""}`}>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex items-center gap-1.5 text-[13px] font-medium">{a.name}{a.novel && <Pill tone="brand">novel</Pill>}</span>
            <span className="truncate text-[13px] text-fg-3">{a.desc}</span>
          </div>
          <Button variant={a.novel ? "primary" : "secondary"} disabled={busy !== null} onClick={() => launch(a.type, a.name)}>
            {busy === a.type ? "Sent" : "Launch"}
          </Button>
        </div>
      ))}
      {msg && <p className="text-xs leading-[18px] text-fg-2">{msg}</p>}
    </Panel>
  );
}
