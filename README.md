# Argus · real-time payment fraud detection

A live, explainable fraud-detection system for a simulated UK bank: streaming features, a tuned LightGBM model, conformal approve / review / block decisions with error guarantees, TreeSHAP reason codes, and live drift monitoring. It has a working website where you can launch attacks and watch them get caught.

**Live demo:** https://argus-fraud.vercel.app · **API:** https://argus-api-b77i.onrender.com · **Design:** [Figma file](https://www.figma.com/design/9ULVNyES4xCA4IFSPVsh5w)

## Results (11 unseen test days: 131,687 payments, 611 fraud)

| | Hand-written rules | **Argus** |
|---|---|---|
| Fraud caught | 50.1% | **96.1%** |
| Fraud £ stopped | 75.6% | **97.0%** |
| Alert precision | 18.7% | **65.3%** |
| Total cost (missed fraud + £4 reviews + £25 friction) | £60,178 | **£10,035** |

Approving everything would cost £219,793.

- Model quality: PR-AUC **0.890**, ROC-AUC 0.998, recall 98.0% at 1% FPR and 92.6% at 0.1% FPR.
- Recall by attack type: account takeover 98.4%, APP scam 89.6%, card testing 99.5%.
- Conformal guarantees, both held on test:
  - fraud auto-approved: 3.9%, against a target of ≤ 10%;
  - good customers auto-blocked: 0.078%, against a target of ≤ 0.2%.

## What makes it more than a notebook

- **One feature engine for training and serving.** The training set is built by replaying history through the same `FeatureEngine` the API uses, so there's no train/serve skew. Every feature only sees the past, and unit tests enforce this.
- **Time-based splits.** Train (days 10–49), then validate (50–57), then calibrate (58–63), then test (64–74). There are no random splits that leak future fraud rings.
- **Realistic, messy data.** The simulator includes legit look-alikes: gamers' micro top-ups, VPN users, shared family tablets, and large first-time transfers to new businesses. It also has stealthy attackers, 6% unreported fraud, and friendly-fraud disputes. The first version scored PR-AUC 0.998 and was rejected as unrealistic.
- **Leakage hunting.** Live drift monitoring showed that `device_age_days` was really a clock: the simulation has no devices before day 0, so it counted days since the simulation began. It was the model's top feature. It's now capped at "is this a brand-new device", and the model is retrained.
- **Decisions with guarantees.** Mondrian (class-conditional) split-conformal prediction on a held-out calibration week sets the review and block thresholds. There's no hand-picked cut-off.
- **Explanations.** Per-payment TreeSHAP (`pred_contrib`) is turned into plain-language reason codes, such as "Payee received money from 3 other customers this week".
- **Drift.** PSI runs on every feature and on the score, plus live coverage of the conformal guarantee. Launch the held-out *crypto cash-out* attack and watch it fire.

## Architecture

```
simulator (agent-based bank) ─► FeatureEngine (35 streaming features) ─► LightGBM + isotonic calibration
                                                                           │
                       conformal policy ◄──────────────────────────────────┘
                              │
FastAPI: asyncio clock ×60, WebSocket /ws/stream, /api/score, /api/attack, /api/drift, delayed label reveal
                              │
Next.js 16 + Tailwind 4 dashboard: Live monitor · Alerts · Model · Drift · Playground · How it works
```

## Run locally

```bash
python -m venv .venv && .venv/Scripts/pip install -r requirements.txt   # Windows; use .venv/bin on macOS/Linux
python -m argus.data                 # ~780k simulated payments -> data/transactions.parquet
python -m argus.train --trials 12    # Optuna + LightGBM + calibration + conformal -> artifacts/
python -m pytest tests               # leakage and determinism tests
uvicorn api.main:app --port 8000
cd web && npm install && npm run dev # http://localhost:3000
```

## Deploy

- **API:** Render free web service from `render.yaml` (Docker), or any container host (`Dockerfile`).
- **Web:** Vercel, with `NEXT_PUBLIC_ARGUS_API` set to the API URL.

All data is synthetic. No real customer data is used anywhere.
