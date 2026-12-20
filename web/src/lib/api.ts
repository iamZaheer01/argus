export const API = (process.env.NEXT_PUBLIC_ARGUS_API ?? "http://localhost:8000").replace(/\/$/, "");
export const WS_URL = API.replace(/^http/, "ws") + "/ws/stream";

export type Decision = "approve" | "review" | "block";

export interface Reason {
  feature: string;
  value: number | string | null;
  impact: number;
  text: string;
}

export interface Txn {
  txn_id: string;
  ts: number;
  time: string;
  customer_id: string;
  channel: "in_store" | "online" | "transfer";
  category: string;
  amount: number;
  merchant_id: string | null;
  payee_id: string | null;
  device_id: string | null;
  ip_country: string | null;
  lat: number | null;
  lon: number | null;
  risk: number;
  decision: Decision;
  reasons: Reason[];
  flags?: { payee_new: number | null; cop_result: string; device_new: boolean; ip_foreign: boolean };
  label?: { is_fraud: number; fraud_type: string | null };
  features?: Record<string, number | string | null>;
}

export interface Summary {
  sim_time: string;
  speed: number;
  tps: number;
  totals: { txns: number; approve: number; review: number; block: number };
  window_hours: number;
  labelled: number;
  fraud_seen: number;
  fraud_caught: number;
  recall: number | null;
  fraud_amount_prevented: number;
  fraud_amount_missed: number;
  alert_precision: number | null;
  legit_blocked: number;
  by_type: Record<string, { n: number; caught: number }>;
  thresholds: { review: number; block: number };
  attacks: { type: string; victims: number; sim_time: string; novel: boolean }[];
}

export interface DriftReport {
  window: number;
  score_psi: number | null;
  score_status: string;
  features: { feature: string; psi: number | null; status: string }[];
  conformal: { target_fraud_coverage: number; live_fraud_coverage: number | null; n_fraud: number; status: string };
}

export interface PolicyReport {
  fraud_caught_rate: number;
  fraud_amount_caught_rate: number;
  review_rate: number;
  block_rate: number;
  legit_blocked_rate: number;
  alert_precision: number;
  cost: { fraud_loss: number; review_cost: number; friction_cost: number; total: number };
  by_type: Record<string, number>;
}

export interface Metrics {
  data: Record<string, { rows: number; fraud: number; days: number[] }>;
  model: { roc_auc: number; pr_auc: number; recall_at_1pct_fpr: number; recall_at_0_1pct_fpr: number; brier: number; n_trees: number };
  rules_baseline: PolicyReport;
  argus_policy: PolicyReport;
  approve_all: { cost: PolicyReport["cost"] };
  conformal: { alpha_fraud: number; alpha_legit: number; t_review: number; t_block: number;
    test_fraud_auto_approved: number; test_legit_auto_blocked: number };
  curves: { pr: { recall: number; precision: number }[]; roc: { fpr: number; tpr: number }[];
    calibration: { predicted: number; observed: number; n: number }[] };
  feature_importance: { feature: string; gain: number }[];
}

export async function getJSON<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(API + path, { cache: "no-store", ...init });
  if (!r.ok) {
    let msg = `${r.status}`;
    try { msg = (await r.json()).detail ?? msg; } catch {}
    throw new Error(msg);
  }
  return r.json() as Promise<T>;
}

export const postJSON = <T,>(path: string, body: unknown) =>
  getJSON<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
