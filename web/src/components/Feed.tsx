"use client";

import type { Txn } from "@/lib/api";
import { describe, gbp, risk, simClock } from "@/lib/format";
import { DecisionPill, RiskBar } from "./ui";

/** Figma: Live transactions panel (Feed Row instances) */
export function Feed({ txns, onSelect, selected }: { txns: Txn[]; onSelect: (id: string) => void; selected?: string | null }) {
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full min-w-[760px] table-fixed border-collapse text-left">
        <colgroup>
          <col className="w-[80px]" /><col className="w-[108px]" /><col className="w-[80px]" /><col />
          <col className="w-[100px]" /><col className="w-[136px]" /><col className="w-[122px]" />
        </colgroup>
        <thead className="sticky top-0 z-10 bg-raised">
          <tr className="label">
            <th className="py-2 pl-4 font-medium">Time</th>
            <th className="py-2 font-medium">Txn</th>
            <th className="py-2 font-medium">Customer</th>
            <th className="py-2 font-medium">Type</th>
            <th className="py-2 pr-4 text-right font-medium">Amount</th>
            <th className="py-2 font-medium">Risk</th>
            <th className="py-2 pr-4 font-medium">Decision</th>
          </tr>
        </thead>
        <tbody>
          {txns.map((t) => (
            <tr key={t.txn_id} onClick={() => onSelect(t.txn_id)}
              className={`row-new h-11 cursor-pointer border-b border-line text-[13px] transition-colors hover:bg-hover ${t.decision === "block" ? "bg-bad-soft/35" : ""} ${selected === t.txn_id ? "!bg-hover" : ""}`}>
              <td className="tabular pl-4 font-mono text-xs text-fg-3">{simClock(t.time).t}</td>
              <td className="tabular truncate font-mono text-xs text-fg-2">{t.txn_id}</td>
              <td className="tabular font-mono text-xs text-fg-2">{t.customer_id}</td>
              <td className="truncate pr-3">
                {describe(t)}
                {t.label?.is_fraud === 1 && <span className="ml-2 text-[11px] font-medium uppercase tracking-wider text-bad">fraud</span>}
              </td>
              <td className="tabular pr-4 text-right font-mono text-xs">{gbp(t.amount, 2)}</td>
              <td>
                <span className="inline-flex items-center gap-2">
                  <RiskBar value={t.risk} d={t.decision} width={64} />
                  <span className="tabular font-mono text-xs">{risk(t.risk)}</span>
                </span>
              </td>
              <td className="pr-4"><DecisionPill d={t.decision} /></td>
            </tr>
          ))}
          {txns.length === 0 && (
            <tr><td colSpan={7} className="py-16 text-center text-[13px] text-fg-3">Waiting for transactions…</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
