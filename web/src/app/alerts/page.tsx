"use client";

import { useCallback, useEffect, useState } from "react";
import { Feed } from "@/components/Feed";
import { TxnDrawer } from "@/components/TxnDrawer";
import { Offline, PageHeader, Panel, Pill } from "@/components/ui";
import { getJSON, type Summary, type Txn } from "@/lib/api";
import { FRAUD_LABEL } from "@/lib/format";

export default function Alerts() {
  const [alerts, setAlerts] = useState<Txn[]>([]);
  const [s, setS] = useState<Summary | null>(null);
  const [offline, setOffline] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const close = useCallback(() => setSelected(null), []);

  useEffect(() => {
    const load = () => Promise.all([getJSON<Txn[]>("/api/live/recent?alerts_only=true&limit=100"), getJSON<Summary>("/api/live/summary")])
      .then(([a, sum]) => { setAlerts(a); setS(sum); setOffline(false); }).catch(() => setOffline(true));
    load();
    const iv = setInterval(load, 2500);
    return () => clearInterval(iv);
  }, []);

  const labelled = alerts.filter((a) => a.label);
  const tp = labelled.filter((a) => a.label!.is_fraud === 1).length;

  return (
    <>
      <PageHeader title="Alerts" subtitle="Everything Argus sent to review or blocked, with the real outcome once the label arrives."
        right={labelled.length > 0 && <Pill tone="brand">{tp} of {labelled.length} confirmed fraud</Pill>} />
      {offline && <Offline />}
      {s && Object.keys(s.by_type).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(s.by_type).map(([k, v]) => (
            <Pill key={k} tone={v.caught / v.n > 0.8 ? "ok" : v.caught / v.n > 0.5 ? "warn" : "bad"}>
              {FRAUD_LABEL[k] ?? k}: caught {v.caught}/{v.n}
            </Pill>
          ))}
        </div>
      )}
      <Panel title="Alert queue" className="min-h-[600px] flex-1" bodyClass="flex flex-col">
        <Feed txns={alerts} onSelect={setSelected} selected={selected} />
      </Panel>
      {selected && <TxnDrawer id={selected} onClose={close} thresholds={s?.thresholds} />}
    </>
  );
}
