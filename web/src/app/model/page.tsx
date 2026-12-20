"use client";

import { useEffect, useState } from "react";
import { Kpi, Offline, PageHeader, Panel, Pill } from "@/components/ui";
import { getJSON, type Metrics } from "@/lib/api";
import { FRAUD_LABEL, gbp, num, pct } from "@/lib/format";

const nice = (f: string) => f.replace(/_/g, " ").replace(/\bcust\b/, "customer").replace(/\bcop\b/, "name check");

/** Figma: 03 · Model performance */
export default function ModelPage() {
  const [m, setM] = useState<Metrics | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { getJSON<Metrics>("/api/metrics").then(setM).catch(() => setErr(true)); }, []);
  if (err) return <><PageHeader title="Model performance" subtitle="Offline evaluation" /><Offline /></>;
  if (!m) return <PageHeader title="Model performance" subtitle="Loading…" />;

  const v = m.vigil_policy, r = m.rules_baseline, all = m.approve_all.cost.total;
  const test = m.data.test;
  const W = 420, H = 260, P = 36;
  const px = (x: number) => P + x * (W - P - 8), py = (y: number) => H - P - y * (H - P - 8);
  const pr = [...m.curves.pr].sort((a, b) => a.recall - b.recall);
  const path = pr.map((p, i) => `${i ? "L" : "M"}${px(p.recall).toFixed(1)},${py(p.precision).toFixed(1)}`).join(" ");
  const costs = [["Approve everything", all, "bg-fg-3"], ["Hand-written rules", r.cost.total, "bg-warn"], ["Vigil", v.cost.total, "bg-brand"]] as const;
  const maxCost = Math.max(...costs.map((c) => c[1]));
  const fi = m.feature_importance.slice(0, 10);
  const maxGain = fi[0]?.gain || 1;

  return (
    <>
      <PageHeader title="Model performance"
        subtitle={`LightGBM, tuned with Optuna, scored on ${test.days[1] - test.days[0]} unseen days (${num(test.rows)} payments, ${num(test.fraud)} fraud). Splits are by time, never random.`}
        right={<Pill tone="brand">{m.model.n_trees} trees</Pill>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi label="PR-AUC" value={m.model.pr_auc.toFixed(3)} context={`base rate ${pct(test.fraud / test.rows, 2)}`} />
        <Kpi label="ROC-AUC" value={m.model.roc_auc.toFixed(3)} context="ranking quality" />
        <Kpi label="Recall @ 1% FPR" value={pct(m.model.recall_at_1pct_fpr)} context={`@ 0.1% FPR: ${pct(m.model.recall_at_0_1pct_fpr)}`} />
        <Kpi label="Fraud £ stopped" value={pct(v.fraud_amount_caught_rate)} context={`rules stop ${pct(r.fraud_amount_caught_rate)}`} accent="ok" />
        <Kpi label="Cost vs rules" value={`−${pct(1 - v.cost.total / r.cost.total, 0)}`} context={`${gbp(r.cost.total - v.cost.total, 0)} saved in ${test.days[1] - test.days[0]} days`} accent="ok" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Panel title="Precision vs recall" right={<span className="font-mono text-xs text-fg-3">test period</span>}>
          <svg viewBox={`0 0 ${W} ${H}`} className="max-h-[320px] w-full">
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <g key={t}>
                <line x1={px(0)} x2={px(1)} y1={py(t)} y2={py(t)} stroke="#1f2935" />
                <text x={P - 6} y={py(t) + 4} textAnchor="end" className="fill-fg-3 font-mono text-[10px]">{t}</text>
                <text x={px(t)} y={H - P + 16} textAnchor="middle" className="fill-fg-3 font-mono text-[10px]">{t}</text>
              </g>
            ))}
            <text x={px(0.5)} y={H - 4} textAnchor="middle" className="fill-fg-3 text-[10px]">recall: share of fraud flagged</text>
            <path d={path} fill="none" stroke="#7c5cff" strokeWidth={2.5} />
            <circle cx={px(r.fraud_caught_rate)} cy={py(r.alert_precision)} r={6} fill="#ffb020" />
            <text x={px(r.fraud_caught_rate) + 10} y={py(r.alert_precision) + 4} className="fill-warn text-[11px]">rules</text>
            <circle cx={px(v.fraud_caught_rate)} cy={py(v.alert_precision)} r={6} fill="#7c5cff" stroke="#e8edf3" strokeWidth={2} />
            <text x={px(v.fraud_caught_rate) - 10} y={py(v.alert_precision) - 10} textAnchor="end" className="fill-fg text-[11px]">Vigil policy</text>
          </svg>
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel title="Cost over the test period" right={<span className="font-mono text-xs text-fg-3">missed fraud + reviews + friction</span>} bodyClass="px-4 pb-4 flex flex-col gap-3">
            {costs.map(([name, val, c]) => (
              <div key={name} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[13px]"><span className="text-fg-2">{name}</span><span className="tabular font-mono">{gbp(val, 0)}</span></div>
                <div className="h-2 rounded-full bg-raised"><div className={`h-full rounded-full ${c}`} style={{ width: `${(val / maxCost) * 100}%` }} /></div>
              </div>
            ))}
          </Panel>
          <Panel title="Conformal guarantees" right={<Pill tone={m.conformal.test_fraud_auto_approved <= m.conformal.alpha_fraud ? "ok" : "bad"}>held on test</Pill>} bodyClass="px-4 pb-4 flex flex-col gap-3">
            <Guarantee label="Fraud auto-approved" target={m.conformal.alpha_fraud} got={m.conformal.test_fraud_auto_approved} />
            <Guarantee label="Good customers auto-blocked" target={m.conformal.alpha_legit} got={m.conformal.test_legit_auto_blocked} digits={3} />
            <p className="text-xs leading-[18px] text-fg-3">
              Thresholds come from class-conditional split conformal prediction on a held-out calibration week:
              review ≥ {m.conformal.t_review.toFixed(3)}, block ≥ {m.conformal.t_block.toFixed(3)}.
            </p>
          </Panel>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Caught by attack type" bodyClass="px-4 pb-4 flex flex-col gap-3">
          {Object.entries(v.by_type).map(([k, val]) => (
            <div key={k} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[13px]">
                <span>{FRAUD_LABEL[k] ?? k}</span>
                <span className="tabular font-mono text-xs"><span className="text-fg-3">rules {pct(r.by_type[k] ?? 0, 0)} · </span>{pct(val, 1)}</span>
              </div>
              <div className="relative h-2 rounded-full bg-raised">
                <div className="h-full rounded-full bg-brand" style={{ width: `${val * 100}%` }} />
                <div className="absolute top-[-3px] h-[14px] w-[2px] bg-warn" style={{ left: `${(r.by_type[k] ?? 0) * 100}%` }} />
              </div>
            </div>
          ))}
          <p className="text-xs text-fg-3">Amber tick = hand-written rules. Scams are hardest: the real customer pays from their own phone. First-party disputes (friendly fraud) are left in the labels as noise; no model can see them coming.</p>
        </Panel>
        <Panel title="What the model relies on" right={<span className="font-mono text-xs text-fg-3">total gain</span>} bodyClass="px-4 pb-4 flex flex-col gap-2">
          {fi.map((f) => (
            <div key={f.feature} className="grid grid-cols-[190px_1fr] items-center gap-3 text-[13px]">
              <span className="truncate text-fg-2">{nice(f.feature)}</span>
              <div className="h-1.5 rounded-full bg-raised"><div className="h-full rounded-full bg-brand/80" style={{ width: `${(f.gain / maxGain) * 100}%` }} /></div>
            </div>
          ))}
        </Panel>
      </div>
    </>
  );
}

function Guarantee({ label, target, got, digits = 1 }: { label: string; target: number; got: number; digits?: number }) {
  const ok = got <= target;
  return (
    <div className="flex items-center justify-between rounded-[10px] bg-raised px-3.5 py-2.5 text-[13px]">
      <span>{label}</span>
      <span className="tabular font-mono text-xs"><span className="text-fg-3">target ≤ {pct(target, digits)} · </span><span className={ok ? "text-ok" : "text-bad"}>{pct(got, digits)}</span></span>
    </div>
  );
}
