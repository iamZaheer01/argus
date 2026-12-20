"""Load trained artifacts and score transactions with decisions + human-readable reasons."""
from __future__ import annotations

import json
import math
from pathlib import Path

import lightgbm as lgb
import numpy as np
import pandas as pd

from .features import CATEGORICAL, FEATURES

ART = Path(__file__).resolve().parents[1] / "artifacts"
DECISIONS = ("approve", "review", "block")


def _fmt_money(x):
    return f"£{x:,.0f}" if x >= 10 else f"£{x:,.2f}"


def reason_text(f: str, v) -> str:
    """Turn a feature + its value into language an analyst (or customer) understands."""
    nan = v is None or (isinstance(v, float) and math.isnan(v))
    texts = {
        "device_known": "Payment from a device this customer has never used" if v == 0 else "",
        "device_n_customers_7d": f"Device also used by {int(v)} other account(s) this week" if not nan and v else "",
        "payee_new": "First ever payment to this payee" if v == 1 else "",
        "payee_senders_24h": f"Payee received money from {int(v)} other customer{'' if int(v) == 1 else 's'} in 24h" if not nan else "",
        "payee_senders_7d": f"Payee received money from {int(v)} other customer{'' if int(v) == 1 else 's'} this week" if not nan else "",
        "payee_account_age_days": f"Payee account is only {int(v)} days old" if not nan and v < 120 else "",
        "cop_result": {"no_match": "Payee name does NOT match the account (Confirmation of Payee)",
                       "close_match": "Payee name is only a close match"}.get(str(v), ""),
        "small_txn_1h": f"{int(v)} tiny online payments in the last hour (card-testing pattern)" if not nan else "",
        "distinct_merchants_1h": f"{int(v)} different merchants in the last hour" if not nan else "",
        "ip_foreign": "Connection from outside the customer's usual country" if v == 1 else "",
        "ip_country_new": "First time seen from this country" if v == 1 else "",
        "speed_kmh": f"Implied travel speed {v:,.0f} km/h since last payment" if not nan else "",
        "km_from_home": f"{v:,.0f} km from the customer's usual area" if not nan else "",
        "amount_z": f"Amount is {v:.1f} std above this customer's normal" if not nan and v > 0.5 else "",
        "amount_to_max_transfer": f"{v:.1f}x the customer's largest previous transfer" if not nan else "",
        "amount_to_max_7d": f"{v:.1f}x the customer's largest payment this week" if not nan else "",
        "amount": f"High amount ({_fmt_money(v)})" if not nan else "",
        "log_amount": f"High amount ({_fmt_money(math.exp(v))})" if not nan else "",
        "payee_inflow_24h": f"Payee received {_fmt_money(v)} from other customers in 24h" if not nan and v else "",
        "cust_amt_sum_24h": f"{_fmt_money(v)} spent in the last 24h" if not nan else "",
        "cust_transfers_7d": f"{int(v)} transfers this week" if not nan else "",
        "is_night": "Night-time activity (00:00-06:00)" if v == 1 else "",
        "hour": f"Unusual time of day ({int(v):02d}:00)" if not nan else "",
        "category_first_time": "First purchase in this category" if v == 1 else "",
        "category": f"Merchant category: {str(v).replace('_', ' ')}",
        "channel": f"Channel: {str(v).replace('_', ' ')}",
        "cust_txn_1h": f"{int(v)} payments in the last hour (velocity)" if not nan else "",
        "cust_txn_24h": f"{int(v)} payments in the last 24h" if not nan else "",
        "cust_new_payees_24h": f"{int(v)} new payees added in 24h" if not nan else "",
        "log_secs_since_last": "Rapid succession of payments" if not nan and v < 6 else "",
        "cust_history_len": "Little history on this account" if not nan and v < 20 else "",
        "device_age_days": f"Device first seen {v:.1f} days ago" if not nan and v < 7 else "",
    }
    return texts.get(f, f.replace("_", " "))


class Scorer:
    def __init__(self, art: Path = ART):
        self.booster = lgb.Booster(model_file=str(art / "model.txt"))
        cal = json.loads((art / "calibrator.json").read_text())
        self.cx, self.cy = np.array(cal["x"]), np.array(cal["y"])
        self.policy = json.loads((art / "policy.json").read_text())
        self.t_review, self.t_block = self.policy["t_review"], self.policy["t_block"]

    def frame(self, feats: list[dict]) -> pd.DataFrame:
        df = pd.DataFrame(feats)[FEATURES]
        for col, cats in CATEGORICAL.items():
            df[col] = pd.Categorical(df[col].astype(str), categories=cats)
        for col in FEATURES:
            if col not in CATEGORICAL:
                df[col] = pd.to_numeric(df[col], errors="coerce").astype(float)
        return df

    def score(self, feats: list[dict], top_k: int = 3) -> list[dict]:
        X = self.frame(feats)
        raw = self.booster.predict(X)
        p = np.interp(raw, self.cx, self.cy)
        contrib = self.booster.predict(X, pred_contrib=True) if top_k else np.zeros((len(X), len(FEATURES) + 1))  # TreeSHAP
        out = []
        for i in range(len(X)):
            d = 2 if p[i] >= self.t_block else (1 if p[i] >= self.t_review else 0)
            c = contrib[i, :-1]
            order = np.argsort(-c)
            reasons = []
            for j in order[: top_k + 10]:
                if c[j] <= 0 or len(reasons) >= top_k:
                    break
                f = FEATURES[j]
                v = feats[i].get(f)
                text = reason_text(f, v)
                if not text or any(r["text"] == text for r in reasons):   # benign state or duplicate (amount/log_amount)
                    continue
                reasons.append({"feature": f, "value": None if (isinstance(v, float) and math.isnan(v)) else v,
                                "impact": round(float(c[j]), 3), "text": text})
            out.append({"risk": round(float(p[i]), 5), "raw": float(raw[i]), "decision": DECISIONS[d],
                        "reasons": reasons})
        return out
