"use client";

import { useCallback, useState } from "react";
import { Feed } from "@/components/Feed";
import { AttackPanel, RiskStream } from "@/components/LivePanels";
import { TxnDrawer } from "@/components/TxnDrawer";
import { Kpi, Offline, PageHeader, Panel, Pill } from "@/components/ui";
import { gbp, num, pct, simClock } from "@/lib/format";
import { useLive } from "@/lib/useLive";

/** Figma: 01 · Live monitor */
export default function LiveMonitor() {
  const [paused, setPaused] = useState(false);
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const { txns, summary: s, status, risks } = useLive(paused);
  const close = useCallback(() => setSelected(null), []);
  const shown = alertsOnly ? txns.filter((t) => t.decision !== "approve") : txns;
  const clock = s ? simClock(s.sim_time) : null;

  return (
    <>
      <PageHeader
        title="Live monitor"
        subtitle="Every payment scored in milliseconds, explained, and audited."
        right={<>
          {clock && <span className="tabular font-mono text-xs text-fg-2">{clock.day} · {clock.t} sim</span>}
          {status === "live" ? <Pill tone="ok">streaming · {s?.tps ?? 0} tx/s</Pill>
            : status === "connecting" ? <Pill tone="warn">connecting</Pill> : <Pill tone="bad">offline</Pill>}
        </>}
      />
      {status === "offline" && <Offline />}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi label="Transactions scored" value={s ? num(s.totals.txns) : "—"} context="since stream start" />
        <Kpi label={`Fraud caught · ${s?.window_hours ?? 24}h`} value={pct(s?.recall)}
          context={s ? `${s.fraud_caught} of ${s.fraud_seen} fraud payments` : "waiting for labels"} />
        <Kpi label="Money protected" value={s ? gbp(s.fraud_amount_prevented, 0) : "—"}
          context={s ? `${gbp(s.fraud_amount_missed, 0)} slipped through` : ""} />
        <Kpi label="Alert precision" value={pct(s?.alert_precision)}
          context={s?.alert_precision ? `1 in ${(1 / s.alert_precision).toFixed(1)} alerts is real fraud` : "of flagged payments"} />
        <Kpi label="Good customers blocked" value={s ? num(s.legit_blocked) : "—"} context="guarantee: ≤ 0.2% of legit" />
      </div>

      <div className="flex min-h-[560px] flex-1 flex-col gap-6 xl:flex-row">
        <Panel title="Live transactions" className="min-h-[520px] flex-1" bodyClass="flex flex-col"
          right={<div className="flex gap-1.5">
            <button onClick={() => setAlertsOnly(false)}><Pill tone={!alertsOnly ? "brand" : "neutral"}>all</Pill></button>
            <button onClick={() => setAlertsOnly(true)}><Pill tone={alertsOnly ? "brand" : "neutral"}>alerts only</Pill></button>
            <button onClick={() => setPaused((p) => !p)}><Pill tone={paused ? "warn" : "neutral"}>{paused ? "paused" : "pause"}</Pill></button>
          </div>}>
          <Feed txns={shown} onSelect={setSelected} selected={selected} />
        </Panel>
        <div className="flex w-full shrink-0 flex-col gap-6 xl:w-[340px]">
          <RiskStream risks={risks} thresholds={s?.thresholds} />
          <AttackPanel />
        </div>
      </div>
      {selected && <TxnDrawer id={selected} onClose={close} thresholds={s?.thresholds} />}
    </>
  );
}
