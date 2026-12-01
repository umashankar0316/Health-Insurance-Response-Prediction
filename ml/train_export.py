"""
Train the model exactly like the notebook (same cleaning, features and parameters)
and export everything the Express app needs into server/model/:

  model.json            -> the Gradient Boosting trees + preprocessing settings
  lookups.json          -> region counts used for the 2 engineered features
  model_info.json      -> metrics, ROC curve, feature importance, charts data
  test_customers.json  -> the 20% held-out customers with their predicted score

Run:  python train_export.py      (needs ml/data/train_Df64byy.csv)
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score, precision_score,
                             recall_score, roc_auc_score, roc_curve)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

ROOT = Path(__file__).resolve().parent
CSV = ROOT / "data" / "train_Df64byy.csv"
OUT = ROOT.parent / "server" / "model"
OUT.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------- 1. load
raw = pd.read_csv(CSV)
df = raw.copy()

# ---------------------------------------------------------------- 2. clean (same as notebook)
df["Holding_Policy_Duration"] = df["Holding_Policy_Duration"].replace("14+", "15").astype(float)
df["Health Indicator"] = df["Health Indicator"].fillna("X0")                 # X0 = unknown
df[["Holding_Policy_Duration", "Holding_Policy_Type"]] = df[["Holding_Policy_Duration", "Holding_Policy_Type"]].fillna(0)  # 0 = no policy
df = df.drop_duplicates(subset=df.columns.drop("ID"))

q1, q3 = df["Reco_Policy_Premium"].quantile([0.25, 0.75])
premium_cap = float(q3 + 1.5 * (q3 - q1))
df["Reco_Policy_Premium"] = df["Reco_Policy_Premium"].clip(upper=premium_cap)

df["Accomodation_Type"] = df["Accomodation_Type"].map({"Rented": 0, "Owned": 1})
df["Reco_Insurance_Type"] = df["Reco_Insurance_Type"].map({"Individual": 0, "Joint": 1})
df["Is_Spouse"] = df["Is_Spouse"].map({"No": 0, "Yes": 1})
df["City_Code"] = df["City_Code"].str.replace("C", "").astype(int)
df["Health Indicator"] = df["Health Indicator"].str.replace("X", "").astype(int)

# ---------------------------------------------------------------- 3. feature engineering
df["Region_Count"] = df.groupby("Region_Code")["ID"].transform("count")
df["Region_Cat_Count"] = df.groupby(["Region_Code", "Reco_Policy_Cat"])["ID"].transform("count")

region_code = df["Region_Code"].copy()   # kept only for lookups / display
ids = df["ID"].copy()
df = df.drop(columns=["ID", "Region_Code"])
print("Final shape:", df.shape)

# ---------------------------------------------------------------- 4. split
X = df.drop(columns="Response")
y = df["Response"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
scaler = StandardScaler()
X_train_sc = scaler.fit_transform(X_train)
X_test_sc = scaler.transform(X_test)

# ---------------------------------------------------------------- 5. train 4 models
lr = LogisticRegression(class_weight="balanced", max_iter=1000).fit(X_train_sc, y_train)
dt = DecisionTreeClassifier(max_depth=6, class_weight="balanced", random_state=42).fit(X_train, y_train)
rf = RandomForestClassifier(n_estimators=200, max_depth=12, min_samples_leaf=5, class_weight="balanced",
                            random_state=42, n_jobs=-1).fit(X_train, y_train)
gb = HistGradientBoostingClassifier(max_iter=300, learning_rate=0.05, class_weight="balanced",
                                    random_state=42).fit(X_train, y_train)


def evaluate(name, model, Xt):
    pred = model.predict(Xt)
    prob = model.predict_proba(Xt)[:, 1]
    return {"model": name,
            "accuracy": round(accuracy_score(y_test, pred), 3),
            "precision": round(precision_score(y_test, pred), 3),
            "recall": round(recall_score(y_test, pred), 3),
            "f1": round(f1_score(y_test, pred), 3),
            "rocAuc": round(roc_auc_score(y_test, prob), 3)}


metrics = [evaluate("Logistic Regression", lr, X_test_sc), evaluate("Decision Tree", dt, X_test),
           evaluate("Random Forest", rf, X_test), evaluate("Gradient Boosting", gb, X_test)]
for m in metrics:
    print(m)

# ---------------------------------------------------------------- 6. details for the best model (GB)
prob = gb.predict_proba(X_test)[:, 1]
pred = gb.predict(X_test)
tn, fp, fn, tp = confusion_matrix(y_test, pred).ravel()

fpr, tpr, _ = roc_curve(y_test, prob)
idx = np.linspace(0, len(fpr) - 1, 60).astype(int)
roc = [{"fpr": round(float(fpr[i]), 4), "tpr": round(float(tpr[i]), 4)} for i in idx]

order = np.argsort(-prob)
sorted_actual = y_test.values[order]
sorted_prob = prob[order]
n_test = len(prob)
base_rate = float(y_test.mean())
budget_table, thresholds = [], {}
for pct in [10, 20, 30, 50]:
    k = int(n_test * pct / 100)
    reached = sorted_actual[:k].sum() / sorted_actual.sum() * 100
    hit = sorted_actual[:k].mean() * 100
    budget_table.append({"budget": pct, "reachedPct": round(float(reached), 1),
                         "hitRatePct": round(float(hit), 1), "lift": round(float(hit / (base_rate * 100)), 2)})
    thresholds[f"top{pct}"] = float(sorted_prob[k - 1])   # probability needed to be in the top pct%

perm = permutation_importance(gb, X_test, y_test, scoring="roc_auc", n_repeats=3, random_state=42, n_jobs=-1)
importance = sorted(({"feature": f, "importance": round(float(v), 4)} for f, v in zip(X.columns, perm.importances_mean)),
                    key=lambda r: -r["importance"])

# ---------------------------------------------------------------- 7. data insights (for the Insights page)
def rate_table(group, label):
    g = df.groupby(group)["Response"].agg(["mean", "count"]).reset_index()
    return [{label: (str(a) if not isinstance(a, (int, np.integer)) else int(a)),
             "ratePct": round(float(m) * 100, 1), "customers": int(c)} for a, m, c in g.itertuples(index=False)]

age_band = pd.cut(df["Upper_Age"], [17, 30, 45, 60, 75], labels=["18-30", "31-45", "46-60", "61-75"])
region_cat_clip = df["Region_Cat_Count"].clip(upper=8)
insights = {
    "classBalance": {"interested": int(y.sum()), "notInterested": int((y == 0).sum())},
    "byPolicyCat": rate_table("Reco_Policy_Cat", "category"),
    "byAgeBand": rate_table(age_band, "band"),
    "byRegionCat": rate_table(region_cat_clip, "count"),
}

model_info = {
    "rows": int(len(df)), "trainRows": int(len(X_train)), "testRows": int(n_test),
    "interestedRatePct": round(base_rate * 100, 1), "bestModel": "Gradient Boosting",
    "metrics": metrics, "roc": roc,
    "confusion": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    "budgetTable": budget_table, "thresholds": thresholds,
    "importance": importance, "insights": insights,
}
(OUT / "model_info.json").write_text(json.dumps(model_info, separators=(",", ":")))

# ---------------------------------------------------------------- 8. export trees (what Express uses)
trees = []
for it in gb._predictors:          # binary problem -> exactly 1 tree per iteration
    n = it[0].nodes
    trees.append({
        "feature": n["feature_idx"].tolist(),
        "threshold": n["num_threshold"].tolist(),
        "left": n["left"].tolist(),
        "right": n["right"].tolist(),
        "missingLeft": n["missing_go_to_left"].astype(int).tolist(),
        "value": [round(v, 12) for v in n["value"].tolist()],
        "isLeaf": n["is_leaf"].astype(int).tolist(),
    })
model_json = {"features": list(X.columns), "baseline": float(np.ravel(gb._baseline_prediction)[0]),
              "premiumCap": premium_cap, "trees": trees}
(OUT / "model.json").write_text(json.dumps(model_json, separators=(",", ":")))

lookups = {
    "regionCount": {str(k): int(v) for k, v in df.assign(r=region_code).groupby("r")["Region_Count"].first().items()},
    "regionCatCount": {f"{r}|{c}": int(v) for (r, c), v in
                       df.assign(r=region_code).groupby(["r", "Reco_Policy_Cat"])["Region_Cat_Count"].first().items()},
}
(OUT / "lookups.json").write_text(json.dumps(lookups, separators=(",", ":")))

# ---------------------------------------------------------------- 9. held-out customers + their score
rows = []
for i, p in zip(X_test.index, prob):
    r = raw.loc[i]
    dur = r["Holding_Policy_Duration"]
    rows.append({
        "customerId": int(r["ID"]),
        "cityCode": int(str(r["City_Code"]).replace("C", "")),
        "regionCode": int(r["Region_Code"]),
        "accommodation": r["Accomodation_Type"],
        "insuranceType": r["Reco_Insurance_Type"],
        "upperAge": int(r["Upper_Age"]), "lowerAge": int(r["Lower_Age"]),
        "isSpouse": r["Is_Spouse"],
        "healthIndicator": 0 if pd.isna(r["Health Indicator"]) else int(str(r["Health Indicator"]).replace("X", "")),
        "policyDuration": 0 if pd.isna(dur) else (15 if dur == "14+" else int(float(dur))),
        "policyType": 0 if pd.isna(r["Holding_Policy_Type"]) else int(r["Holding_Policy_Type"]),
        "policyCategory": int(r["Reco_Policy_Cat"]),
        "premium": float(r["Reco_Policy_Premium"]),
        "probability": float(p),
        "actual": int(r["Response"]),
    })
(OUT / "test_customers.json").write_text(json.dumps(rows, separators=(",", ":")))

print("Exported", len(trees), "trees,", len(rows), "test customers to", OUT)
