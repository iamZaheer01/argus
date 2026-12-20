"use client";

import { useEffect, useState } from "react";
import { Kpi, Offline, PageHeader, Panel, Pill } from "@/components/ui";
import { getJSON, type DriftReport, type Summary } from "@/lib/api";
import { FRAUD_LABEL, pct, simClock } from "@/lib/format";

const tone = (s: string) => (s === "drift" || s === "violated" ? "bad" : s === "watch" ? "warn" : s === "insufficient" ? "neutral" : "ok");

/** Figma: 04 · Drift & guarantees */
export default function DriftPage() {
  const [d, setD] = useState<DriftReport | null>(null);
  const [s, setS] = useState<Summary | null>(null);
  const [offline, setOffline] = useState(false);
  const [history, setHistory] = useState<{ t: number; psi: number; cov: number | null }[]>([]);

  useEffect(() => {
    const load = () => Promise.all([getJSON<DriftReport>("/api/drift"), getJSON<Summary>("/api/live/summary")])
      .then(([dr, sum]) => {
        setD(dr); setS(sum); setOffline(false);
        setHistory((h) => [...h, { t: Date.now(), psi: dr.score_psi ?? 0, cov: dr.conformal.live_fraud_coverage }].slice(-90));
      }).catch(() => setOffline(true));
    load();
    const iv = setInterval(load, 3000);
    return () => clearInterval(iv);
  }, []);

  const drifting = d?.features.filter((f) => f.status === "drift").length ?? 0;
  const watching = d?.features.filter((f) => f.status === "watch").length ?? 0;
  const novel = s?.attacks.filter((a) => a.novel) ?? [];
  const W = 420, H = 120;
  const maxPsi = Math.max(0.3, ...history.map((h) => h.psi));
  const line = history.map((h, i) => `${i ? "L" : "M"}${((i / Math.max(1, history.length - 1)) * W).toFixed(1)},${(H - (h.psi / maxPsi) * (H - 8)).toFixed(1)}`).join(" ");

  return (
    <>
      <PageHeader title="Drift & guarantees" subtitle="Is today's traffic still the world the model was trained on? Population Stability Index on every feature, live." />
      {offline && <Offline />}
      {novel.length > 0 && d?.conformal.status === "violated" && (
        <div className="rounded-[14px] border border-bad/50 bg-bad-soft px-4 py-3 text-[13px] text-bad">
          A novel attack ({FRAUD_LABEL[novel[novel.length - 1].type]}) started at {simClock(novel[novel.length - 1].sim_time).t} sim. Live fraud coverage fell below the conformal target, so the guarantee no longer holds. Retrain with the new labels.
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Score PSI" value={d?.score_psi?.toFixed(3) ?? "—"} context={<Pill tone={tone(d?.score_status ?? "insufficient")}>{d?.score_status ?? "…"}</Pill>} />
        <Kpi label="Features drifting" value={d ? `${drifting}` : "—"} context={`${watching} on watch · PSI > 0.25 = drift`} accent={drifting ? "bad" : undefined} />
        <Kpi label="Live fraud coverage" value={pct(d?.conformal.live_fraud_coverage)}
          context={d ? `target ≥ ${pct(d.conformal.target_fraud_coverage, 0)} · ${d.conformal.n_fraud} labelled fraud` : ""}
          accent={d?.conformal.status === "violated" ? "bad" : d?.conformal.status === "ok" ? "ok" : undefined} />
        <Kpi label="Window" value={d ? d.window.toLocaleString("en-GB") : "—"} context="most recent scored payments" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
        <Panel title="Score PSI over time" right={<span className="font-mono text-xs text-fg-3">this session</span>}>
          <svg viewBox={`0 0 ${W} ${H}`} className="h-[160px] w-full" preserveAspectRatio="none">
            {[0.1, 0.25].map((t) => <line key={t} x1={0} x2={W} y1={H - (t / maxPsi) * (H - 8)} y2={H - (t / maxPsi) * (H - 8)}
              stroke={t === 0.25 ? "#ff4d5e" : "#ffb020"} strokeOpacity={0.6} strokeDasharray="4 4" />)}
            <path d={line} fill="none" stroke="#7c5cff" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </svg>
          <p className="mt-3 text-xs leading-[18px] text-fg-3">
            Try it: launch the <span className="text-brand">Crypto cash-out</span> attack from the Live monitor. The model never saw it in training,
            so the category mix shifts and coverage of fraud drops. That&apos;s the signal to retrain.
          </p>
        </Panel>
        <Panel title="Feature stability" right={<span className="font-mono text-xs text-fg-3">PSI vs training</span>} bodyClass="max-h-[460px] overflow-auto">
          <table className="w-full text-[13px]">
            <tbody>
              {d?.features.map((f) => (
                <tr key={f.feature} className="border-t border-line">
                  <td className="py-2 pl-4 text-fg-2">{f.feature.replace(/_/g, " ")}</td>
                  <td className="w-[140px] py-2">
                    <div className="h-1.5 rounded-full bg-raised">
                      <div className={`h-full rounded-full ${f.status === "drift" ? "bg-bad" : f.status === "watch" ? "bg-warn" : "bg-ok/70"}`}
                        style={{ width: `${Math.min(100, ((f.psi ?? 0) / 0.5) * 100)}%` }} />
                    </div>
                  </td>
                  <td className="tabular w-[64px] py-2 text-right font-mono text-xs">{f.psi?.toFixed(3) ?? "—"}</td>
                  <td className="w-[110px] py-2 pl-3 pr-4 text-right"><Pill tone={tone(f.status)}>{f.status}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
