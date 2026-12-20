import { PageHeader, Panel, Pill } from "@/components/ui";

const PIPE = [
  ["Simulated bank", "6,000 customers, merchants, payees, devices. 4 attack playbooks + label noise."],
  ["Feature engine", "35 streaming features: velocity, device & payee graphs, geo, Confirmation of Payee."],
  ["LightGBM", "Tuned with Optuna on a later week. Isotonic calibration on the week after."],
  ["Conformal policy", "Class-conditional thresholds: approve / review / block with error guarantees."],
  ["Explain", "TreeSHAP per payment, turned into plain-language reason codes."],
  ["Monitor", "PSI drift on every feature and the score, plus live coverage of the guarantee."],
];

const DECISIONS = [
  ["One feature engine for training and serving",
    "The training set is built by replaying history through the exact object the API uses online. No train/serve skew, and each feature only sees the past (unit-tested)."],
  ["Time-based splits, never random",
    "Train → validate → calibrate → test are consecutive periods. Random splits leak future fraud rings into training and inflate scores."],
  ["Beat the rules, not just a metric",
    "Every result is compared with hand-written bank rules, and costed in pounds: missed fraud + analyst reviews + blocked good customers."],
  ["Guarantees instead of a magic threshold",
    "Mondrian split-conformal prediction picks thresholds so that ≤10% of fraud is auto-approved and ≤0.2% of good customers are auto-blocked, and the test period checks both."],
  ["Realistic, imperfect data",
    "Legit look-alikes (gamers, VPNs, shared tablets, big first-time transfers), stealthy attackers, 6% unreported fraud and friendly-fraud disputes. A 0.998 PR-AUC was rejected as unrealistic."],
  ["Novel attack for drift",
    "Crypto cash-out is held out of training. Launch it live and watch PSI and conformal coverage flag that the world has changed."],
];

/** Figma: How it works */
export default function HowItWorks() {
  return (
    <>
      <PageHeader title="How it works" subtitle="Supervised learning end to end: from simulated payments to explainable, guaranteed decisions in milliseconds." />
      <Panel title="Pipeline" bodyClass="px-4 pb-4">
        <ol className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          {PIPE.map(([t, d], i) => (
            <li key={t} className="relative flex flex-col gap-1.5 rounded-[10px] border border-line bg-raised p-3.5">
              <span className="font-mono text-xs text-brand">0{i + 1}</span>
              <span className="text-[13px] font-medium">{t}</span>
              <span className="text-xs leading-[18px] text-fg-2">{d}</span>
            </li>
          ))}
        </ol>
      </Panel>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DECISIONS.map(([t, d]) => (
          <Panel key={t} title={t} bodyClass="px-4 pb-4">
            <p className="text-[13px] leading-5 text-fg-2">{d}</p>
          </Panel>
        ))}
      </div>
      <Panel title="Stack" bodyClass="px-4 pb-4 flex flex-wrap gap-2">
        {["Python 3.12", "pandas", "LightGBM", "Optuna", "scikit-learn", "FastAPI", "WebSockets", "Next.js 16", "Tailwind 4", "Figma"].map((s) => <Pill key={s} tone="neutral">{s}</Pill>)}
      </Panel>
    </>
  );
}
