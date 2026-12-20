"use client";

import type { Txn } from "@/lib/api";
import { describe, gbp, risk, simClock } from "@/lib/format";
import { Chip, DecisionChip, RiskBar, Skeleton } from "./ui";

/** The ledger: one row per scored payment, newest first. Rows open the detail drawer. */
export function Feed({ txns, onSelect, selected, loading = false, empty = "Waiting for the first payments." }:
  { txns: Txn[]; onSelect: (id: string) => void; selected?: string | null; loading?: boolean; empty?: string }) {
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full min-w-[640px] table-fixed border-collapse text-left">
        <colgroup>
          <col className="w-[104px]" /><col /><col className="w-[84px]" />
          <col className="w-[104px]" /><col className="w-[112px]" /><col className="w-[100px]" />
        </colgroup>
        <thead className="sticky top-0 z-10 bg-paper-2/90 backdrop-blur">
          <tr className="label border-b border-rule">
            <th scope="col" className="py-2.5 pl-5 font-medium">Time</th>
            <th scope="col" className="py-2.5 font-medium">What</th>
            <th scope="col" className="py-2.5 font-medium">Customer</th>
            <th scope="col" className="py-2.5 pr-5 text-right font-medium">Amount</th>
            <th scope="col" className="py-2.5 font-medium">Risk</th>
            <th scope="col" className="py-2.5 pr-5 font-medium">Decision</th>
          </tr>
        </thead>
        <tbody>
          {txns.map((t) => {
            const on = selected === t.txn_id;
            return (
              <tr key={t.txn_id} tabIndex={0} aria-selected={on}
                onClick={() => onSelect(t.txn_id)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect(t.txn_id))}
                className={`h-11 cursor-pointer border-b border-rule text-sm outline-offset-[-2px] transition-colors duration-150 hover:bg-paper-3/60 active:bg-paper-3/60 ${on ? "bg-paper-3/70 shadow-[inset_2px_0_0_var(--color-accent)]" : ""}`}>
                <td className="measured pl-5 pr-3 text-[13px] text-muted">{simClock(t.time).t}</td>
                <td className="truncate pr-3 text-ink-2" title={t.txn_id}>
                  {describe(t)}
                  {t.label?.is_fraud === 1 && <Chip tone="bad" className="ml-2">Fraud</Chip>}
                </td>
                <td className="measured text-[13px] text-muted">{t.customer_id}</td>
                <td className="measured pr-5 text-right text-[13px] text-ink">{gbp(t.amount, 2)}</td>
                <td>
                  <span className="inline-flex items-center gap-2.5">
                    <RiskBar value={t.risk} d={t.decision} width={36} />
                    <span className="measured text-[13px] text-cool">{risk(t.risk)}</span>
                  </span>
                </td>
                <td className="pr-5"><DecisionChip d={t.decision} /></td>
              </tr>
            );
          })}
          {txns.length === 0 && loading && Array.from({ length: 8 }, (_, i) => (
            <tr key={i} className="h-11 border-b border-rule">
              <td className="pl-5"><Skeleton className="h-3 w-14" /></td><td><Skeleton className="h-3 w-48" /></td><td><Skeleton className="h-3 w-12" /></td>
              <td className="pr-5"><Skeleton className="ml-auto h-3 w-16" /></td><td><Skeleton className="h-3 w-20" /></td>
              <td className="pr-5"><Skeleton className="h-4 w-16" /></td>
            </tr>
          ))}
          {txns.length === 0 && !loading && (
            <tr><td colSpan={6} className="px-5 py-16 text-center text-sm text-muted">{empty}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
