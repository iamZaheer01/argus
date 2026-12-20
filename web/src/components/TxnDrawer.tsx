"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { getJSON, type Txn } from "@/lib/api";
import { FRAUD_LABEL, gbp, risk, simClock } from "@/lib/format";
import { Button, DecisionPill, Pill, ReasonRow } from "./ui";

const n = (v: unknown) => (typeof v === "number" ? v : null);

/** Figma: 02 · Transaction detail drawer */
export function TxnDrawer({ id, onClose, thresholds }: { id: string; onClose: () => void; thresholds?: { review: number; block: number } }) {
  const [t, setT] = useState<Txn | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => getJSON<Txn>(`/api/txn/${id}`).then((x) => alive && setT(x)).catch((e) => alive && setErr(String(e.message)));
    load();
    const iv = setInterval(load, 4000);               // picks up the ground-truth label when it arrives
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => { alive = false; clearInterval(iv); window.removeEventListener("keydown", esc); };
  }, [id, onClose]);

  const f = t?.features ?? {};
  const tone = t?.decision === "block" ? "bad" : t?.decision === "review" ? "warn" : "ok";
  const ring = { bad: "#ff4d5e", warn: "#ffb020", ok: "#2bd576" }[tone];
  const heroBg = { bad: "bg-bad-soft border-bad/40", warn: "bg-warn-soft border-warn/40", ok: "bg-ok-soft border-ok/40" }[tone];
  const max = Math.max(0.01, ...(t?.reasons ?? []).map((r) => r.impact));

  const explain = !t || !thresholds ? "" :
    t.decision === "block" ? `Above the block threshold (${thresholds.block.toFixed(2)}): the conformal prediction set is {fraud}, so the payment is stopped.`
    : t.decision === "review" ? `Between the review (${thresholds.review.toFixed(2)}) and block (${thresholds.block.toFixed(2)}) thresholds: too unusual to approve with confidence, not certain enough to block, so the customer gets a step-up check.`
    : `Below the review threshold (${thresholds.review.toFixed(2)}): the conformal set is {legit}, so the payment goes straight through.`;

  const facts: [string, string, boolean?][] = t ? [
    ["Amount", gbp(t.amount, 2)],
    ["Channel", t.channel === "in_store" ? "Card · in store" : t.channel === "online" ? `Card · online · ${t.category.replace(/_/g, " ")}` : "Bank transfer"],
    ...(t.payee_id ? [["Payee", `${t.payee_id}${n(f.payee_account_age_days) != null ? ` · account ${f.payee_account_age_days} days old` : ""}`] as [string, string]] : []),
    ...(t.payee_id ? [["Name check", String(f.cop_result ?? "—").replace("_", " "), f.cop_result !== "match"] as [string, string, boolean]] : []),
    ...(t.device_id ? [["Device", `${t.device_id} · ${f.device_known === 1 ? `known for ${(n(f.device_age_days) ?? 0).toFixed(0)} days` : "never seen before"}`, f.device_known === 0] as [string, string, boolean]] : []),
    ["Location", `${t.ip_country ?? "in store"}${n(f.km_from_home) != null ? ` · ${Math.round(n(f.km_from_home)!)} km from usual area` : ""}`],
    ["Payments in last hour", String(f.cust_txn_1h ?? 0)],
  ] : [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button aria-label="Close" className="absolute inset-0 bg-black/60" onClick={onClose} />
      <aside className="relative flex h-full w-[520px] max-w-full flex-col gap-5 overflow-y-auto border-l border-line-strong bg-surface px-6 py-[22px] shadow-[-16px_0_48px_rgba(0,0,0,0.5)]">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-mono text-xl font-semibold">{id}</h2>
            {t && <span className="font-mono text-xs text-fg-3">{t.customer_id} · {simClock(t.time).day} {simClock(t.time).t} (sim)</span>}
          </div>
          <Button onClick={onClose}><X size={14} /> Close</Button>
        </div>
        {err && <div className="text-[13px] text-warn">Not in the live buffer any more ({err}).</div>}
        {t && (
          <>
            <div className={`flex items-center gap-5 rounded-[14px] border p-4 ${heroBg}`}>
              <svg width="84" height="84" viewBox="0 0 84 84" className="shrink-0 -rotate-90">
                <circle cx="42" cy="42" r="37" fill="none" stroke="#151c26" strokeWidth="8" />
                <circle cx="42" cy="42" r="37" fill="none" stroke={ring} strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={`${Math.max(0.02, t.risk) * 232.5} 232.5`} />
              </svg>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5">
                  <span className="tabular font-mono text-[26px] font-medium">{risk(t.risk)}</span>
                  <DecisionPill d={t.decision} />
                </div>
                <p className="text-[13px] leading-5 text-fg-2">Calibrated fraud probability. {explain}</p>
              </div>
            </div>

            <section className="flex flex-col gap-3">
              <div className="flex justify-between"><span className="label">{t.decision === "approve" ? "Strongest risk signals (outweighed)" : "Why Argus flagged it"}</span><span className="font-mono text-xs text-fg-3">TreeSHAP · log-odds</span></div>
              {t.reasons.length ? t.reasons.map((r) => <ReasonRow key={r.feature} r={r} max={max} />)
                : <p className="text-[13px] text-fg-2">Nothing pushed the risk up: everything about this payment looks normal for this customer.</p>}
            </section>

            <section className="flex flex-col gap-3">
              <span className="label">Payment</span>
              <div className="overflow-hidden rounded-[10px] border border-line">
                {facts.map(([k, v, warn], i) => (
                  <div key={k} className={`flex justify-between gap-4 px-3.5 py-2.5 text-[13px] ${i % 2 ? "bg-raised/50" : ""}`}>
                    <span className="text-fg-3">{k}</span>
                    <span className={`text-right ${warn ? "text-bad" : "text-fg"}`}>{v}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex justify-between"><span className="label">Ground truth</span><span className="font-mono text-xs text-fg-3">revealed after 1 sim-hour</span></div>
              <div className="flex items-center gap-2.5 rounded-[10px] bg-raised px-3.5 py-2.5">
                {!t.label ? <span className="text-[13px] text-fg-2">Pending: in real life this is a chargeback or a scam report days later.</span>
                  : t.label.is_fraud ? (<>
                    <Pill tone="bad">fraud · {FRAUD_LABEL[t.label.fraud_type ?? ""] ?? t.label.fraud_type}</Pill>
                    <span className={`text-[13px] font-medium ${t.decision !== "approve" ? "text-ok" : "text-bad"}`}>
                      {t.decision !== "approve" ? `Caught: ${gbp(t.amount)} protected` : `Missed: ${gbp(t.amount)} lost`}
                    </span></>)
                  : (<>
                    <Pill tone="ok">legit</Pill>
                    <span className={`text-[13px] font-medium ${t.decision === "approve" ? "text-ok" : "text-warn"}`}>
                      {t.decision === "approve" ? "Correctly approved" : t.decision === "review" ? "False alarm: customer saw a step-up check" : "False positive: good customer blocked"}
                    </span></>)}
              </div>
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
