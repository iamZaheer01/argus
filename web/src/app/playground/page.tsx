"use client";

import { useEffect, useState } from "react";
import { Button, DecisionPill, Offline, PageHeader, Panel, ReasonRow } from "@/components/ui";
import { getJSON, postJSON, type Decision, type Reason, type Summary } from "@/lib/api";
import { gbp, risk as fmtRisk } from "@/lib/format";

interface Cust { customer_id: string; history: number; home_country: string | null; devices: string[]; typical_amount: number }
interface Scored { risk: number; decision: Decision; reasons: Reason[]; features: Record<string, number | string | null> }

const PRESETS = {
  scam: { channel: "transfer", amount: 2500, payee: "mule", cop: "no_match", payeeAge: 12, newDevice: false, country: "GB", category: "electronics" },
  normal: { channel: "online", amount: 34, payee: "known", cop: "match", payeeAge: 3000, newDevice: false, country: "GB", category: "grocery" },
  takeover: { channel: "transfer", amount: 1800, payee: "mule", cop: "match", payeeAge: 20, newDevice: true, country: "RO", category: "electronics" },
};

function Seg<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="label">{label}</span>
      <div className="flex gap-1 rounded-md bg-raised p-1">
        {options.map(([v, l]) => (
          <button key={v} onClick={() => onChange(v)}
            className={`flex-1 rounded-md py-1.5 text-[13px] transition-colors ${value === v ? "bg-hover font-medium text-fg" : "text-fg-2 hover:text-fg"}`}>{l}</button>
        ))}
      </div>
    </div>
  );
}

/** Figma: 05 · Playground */
export default function Playground() {
  const [custs, setCusts] = useState<Cust[]>([]);
  const [s, setS] = useState<Summary | null>(null);
  const [offline, setOffline] = useState(false);
  const [cid, setCid] = useState("");
  const [f, setF] = useState(PRESETS.scam);
  const [res, setRes] = useState<Scored | null>(null);
  const [ms, setMs] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getJSON<Cust[]>("/api/customers/sample?n=8").then((c) => { setCusts(c); setCid(c[0]?.customer_id ?? ""); }).catch(() => setOffline(true));
    getJSON<Summary>("/api/live/summary").then(setS).catch(() => {});
  }, []);

  const cust = custs.find((c) => c.customer_id === cid);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  const score = async () => {
    setErr(null);
    const t0 = performance.now();
    try {
      const body = {
        customer_id: cid, channel: f.channel, amount: Number(f.amount),
        category: f.channel === "transfer" ? null : f.category,
        payee_id: f.channel !== "transfer" ? null : f.payee === "mule" ? "MULE" : f.payee === "new" ? `P-new-${Date.now()}` : null,
        payee_account_age_days: f.payeeAge, cop_result: f.cop,
        device_id: f.newDevice ? "D-brand-new" : null, ip_country: f.country,
      };
      const r = await postJSON<Scored>("/api/score", body);
      setMs(performance.now() - t0);
      setRes(r);
    } catch (e) { setErr((e as Error).message); }
  };

  const max = Math.max(0.01, ...(res?.reasons ?? []).map((r) => r.impact));
  const th = s?.thresholds;

  return (
    <>
      <PageHeader title="Playground" subtitle="Craft a payment for a real simulated customer and see how Vigil decides, and why." />
      {offline && <Offline />}
      <div className="grid flex-1 gap-6 xl:grid-cols-[520px_1fr]">
        <Panel title="Payment" bodyClass="px-6 pb-6 flex flex-col gap-[18px]">
          <div className="flex flex-col gap-1.5">
            <span className="label">Customer</span>
            <select value={cid} onChange={(e) => setCid(e.target.value)}
              className="rounded-md border border-line-strong bg-raised px-3 py-2 text-[13px] outline-none focus:border-brand">
              {custs.map((c) => <option key={c.customer_id} value={c.customer_id}>{c.customer_id} · {c.history} payments · typical {gbp(c.typical_amount)}</option>)}
            </select>
          </div>
          <Seg label="Channel" value={f.channel} onChange={(v) => set("channel", v)} options={[["in_store", "In store"], ["online", "Online"], ["transfer", "Transfer"]]} />
          <div className="flex flex-col gap-1.5">
            <span className="label">Amount (£)</span>
            <input type="number" min={1} value={f.amount} onChange={(e) => set("amount", Number(e.target.value))}
              className="tabular rounded-md border border-line-strong bg-raised px-3 py-2 font-mono text-[13px] outline-none focus:border-brand" />
          </div>
          {f.channel === "transfer" ? (<>
            <Seg label="Payee" value={f.payee} onChange={(v) => set("payee", v)} options={[["known", "Paid before"], ["new", "New person"], ["mule", "Shared mule acct"]]} />
            {f.payee !== "known" && <>
              <Seg label="Name check (Confirmation of Payee)" value={f.cop} onChange={(v) => set("cop", v)} options={[["match", "Match"], ["close_match", "Close"], ["no_match", "No match"]]} />
              {f.payee === "new" ? (
                <div className="flex flex-col gap-1.5">
                  <span className="label">Payee account age (days)</span>
                  <input type="number" min={0} value={f.payeeAge} onChange={(e) => set("payeeAge", Number(e.target.value))}
                    className="tabular rounded-md border border-line-strong bg-raised px-3 py-2 font-mono text-[13px] outline-none focus:border-brand" />
                </div>
              ) : (
                <p className="text-xs leading-[18px] text-fg-3">Uses the live mule account that has received money from the most other customers this week, as fraud rings reuse them.</p>
              )}
            </>}
          </>) : (
            <Seg label="Category" value={f.category} onChange={(v) => set("category", v)}
              options={[["grocery", "Grocery"], ["electronics", "Electronics"], ["gift_cards", "Gift cards"], ["crypto_exchange", "Crypto"]]} />
          )}
          {f.channel !== "in_store" && <>
            <Seg label="Device" value={f.newDevice ? "new" : "usual"} onChange={(v) => set("newDevice", v === "new")} options={[["usual", "Usual phone"], ["new", "New device"]]} />
            <Seg label="Connecting from" value={f.country} onChange={(v) => set("country", v)} options={[["GB", "UK"], ["FR", "France"], ["RO", "Romania"], ["SG", "Singapore"]]} />
          </>}
          <div className="flex-1" />
          <div className="flex flex-wrap justify-between gap-2">
            <div className="flex gap-2">
              <Button onClick={() => setF(PRESETS.scam)}>Classic scam</Button>
              <Button onClick={() => setF(PRESETS.takeover)}>Takeover</Button>
              <Button onClick={() => setF(PRESETS.normal)}>Normal</Button>
            </div>
            <Button variant="primary" onClick={score} disabled={!cid}>Score payment</Button>
          </div>
        </Panel>

        <Panel title="Vigil's decision" right={ms != null && <span className="font-mono text-xs text-fg-3">round trip {ms.toFixed(0)} ms</span>} bodyClass="px-6 pb-6 flex flex-col gap-[18px]">
          {err && <p className="text-[13px] text-warn">{err}</p>}
          {!res ? <p className="text-[13px] text-fg-3">Pick a preset or build your own, then hit <span className="text-fg">Score payment</span>.</p> : (<>
            <div className="flex flex-col gap-2.5 rounded-[14px] bg-raised p-[18px]">
              <div className="flex items-center gap-3">
                <span className="tabular font-mono text-[26px] font-medium">{fmtRisk(res.risk)}</span>
                <DecisionPill d={res.decision} />
              </div>
              {th && (
                <div className="relative mt-1 h-2.5">
                  <div className="absolute left-0 top-0.5 h-1.5 rounded-full bg-ok/85" style={{ width: `calc(${th.review * 100}% - 2px)` }} />
                  <div className="absolute top-0.5 h-1.5 rounded-full bg-warn/85" style={{ left: `${th.review * 100}%`, width: `calc(${(th.block - th.review) * 100}% - 2px)` }} />
                  <div className="absolute top-0.5 h-1.5 rounded-full bg-bad/85" style={{ left: `${th.block * 100}%`, right: 0 }} />
                  <div className="absolute -top-0.5 size-3.5 -translate-x-1/2 rounded-full border-[3px] border-canvas bg-fg" style={{ left: `${res.risk * 100}%` }} />
                </div>
              )}
              {th && <div className="flex justify-between font-mono text-xs text-fg-3"><span>approve &lt; {th.review.toFixed(2)}</span><span>review</span><span>block ≥ {th.block.toFixed(2)}</span></div>}
            </div>
            {cust && <p className="text-[13px] leading-5 text-fg-2">
              {cust.customer_id} usually spends about {gbp(cust.typical_amount)}; this is {gbp(Number(f.amount))}
              {res.features.amount_z != null && ` (${Number(res.features.amount_z).toFixed(1)} std from their normal)`}.
            </p>}
            <span className="label">Top reasons</span>
            {res.reasons.length ? res.reasons.map((r) => <ReasonRow key={r.feature} r={r} max={max} />)
              : <p className="text-[13px] text-fg-2">Nothing raised the risk: this looks like a normal payment for this customer.</p>}
            <div className="rounded-[10px] bg-brand-soft px-3 py-2.5 text-[13px] leading-5 text-fg-2">
              Scoring here never changes the customer&apos;s history: features are computed against the live state with <code className="font-mono">update=False</code>.
            </div>
          </>)}
        </Panel>
      </div>
    </>
  );
}
