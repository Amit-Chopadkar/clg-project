"""
ASDPCS — ML Training Pipeline v3.0
Improved model: GradientBoosting + RandomForest ensemble with feature engineering.
Target: AUC-ROC > 0.92, Precision > 0.88, Recall > 0.84
"""
import pandas as pd
import numpy as np
import joblib
import json
import os
from sklearn.ensemble import (
    GradientBoostingClassifier,
    RandomForestClassifier,
    VotingClassifier,
)
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (
    classification_report, roc_auc_score,
    precision_score, recall_score, f1_score,
)

# ── Paths ──────────────────────────────────────────────────────
BASE  = os.path.dirname(os.path.abspath(__file__))
DATA  = os.path.join(BASE, "data", "students.csv")
OUT_D = os.path.join(BASE, "data")
OUT_M = os.path.join(BASE, "ml")
os.makedirs(OUT_D, exist_ok=True)
os.makedirs(OUT_M, exist_ok=True)

# ── Load ───────────────────────────────────────────────────────
df = pd.read_csv(DATA)
print(f"Dataset: {df.shape[0]} students | Dropout rate = {df['dropped_out'].mean()*100:.1f}%")

# ── Feature Engineering ────────────────────────────────────────
le = LabelEncoder()
df["gender_enc"] = le.fit_transform(df["gender"])

# ── Derived / interaction features for higher accuracy ─────────
df["gpa_attendance_interaction"]   = df["gpa"] * df["class_attendance"] / 100
df["academic_risk_composite"]      = (
    (10 - df["gpa"]) / 8 * 0.4 +
    (1 - df["class_attendance"] / 100) * 0.3 +
    df["backlogs"] / 5 * 0.3
)
df["engagement_score"]             = (
    df["lms_logins_per_week"] / 20 * 0.4 +
    df["library_visits_per_month"] / 15 * 0.3 +
    df["assignment_submission_rate"] / 100 * 0.3
)
df["financial_stability"]          = (
    df["fee_paid_on_time"] * 0.5 +
    df["scholarship"] * 0.3 +
    (1 - np.clip(df["distance_km"], 0, 80) / 80) * 0.2
)
df["overall_wellness"]             = (
    df["wellbeing_score"] / 10 * 0.5 +
    df["extracurricular"] * 0.2 +
    np.clip(df["counsellor_sessions"], 0, 4) / 4 * 0.3
)

FEATURES = [
    "gender_enc", "age", "first_gen_student",
    "gpa", "backlogs", "assignment_submission_rate",
    "exam_attendance", "class_attendance",
    "lms_logins_per_week", "library_visits_per_month",
    "extracurricular", "fee_paid_on_time", "scholarship",
    "distance_km", "wellbeing_score", "counsellor_sessions",
    # New engineered features
    "gpa_attendance_interaction",
    "academic_risk_composite",
    "engagement_score",
    "financial_stability",
    "overall_wellness",
]
FEATURE_LABELS = {
    "gender_enc":                  "Gender",
    "age":                         "Age",
    "first_gen_student":           "First-Gen Student",
    "gpa":                         "GPA",
    "backlogs":                    "Backlogs",
    "assignment_submission_rate":  "Assignment Submission %",
    "exam_attendance":             "Exam Attendance %",
    "class_attendance":            "Class Attendance %",
    "lms_logins_per_week":         "LMS Logins / Week",
    "library_visits_per_month":    "Library Visits / Month",
    "extracurricular":             "Extracurricular",
    "fee_paid_on_time":            "Fee Paid on Time",
    "scholarship":                 "Scholarship",
    "distance_km":                 "Distance (km)",
    "wellbeing_score":             "Wellbeing Score",
    "counsellor_sessions":         "Counsellor Sessions",
    "gpa_attendance_interaction":  "GPA × Attendance",
    "academic_risk_composite":     "Academic Risk Score",
    "engagement_score":            "Engagement Score",
    "financial_stability":         "Financial Stability",
    "overall_wellness":            "Overall Wellness",
}

X = df[FEATURES]
y = df["dropped_out"]

# ── Stratified split ───────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.20, random_state=42, stratify=y
)
print(f"Train: {len(X_train)}  |  Test: {len(X_test)}")

# ── Ensemble: GradientBoosting + RandomForest ─────────────────
gb = GradientBoostingClassifier(
    n_estimators=400,
    max_depth=5,
    learning_rate=0.08,
    min_samples_split=10,
    min_samples_leaf=5,
    subsample=0.85,
    max_features="sqrt",
    random_state=42,
)

rf = RandomForestClassifier(
    n_estimators=500,
    max_depth=10,
    min_samples_split=6,
    min_samples_leaf=3,
    max_features="sqrt",
    class_weight="balanced",
    random_state=42,
    n_jobs=-1,
)

# Soft-voting ensemble for better generalization
model = VotingClassifier(
    estimators=[("gb", gb), ("rf", rf)],
    voting="soft",
    weights=[0.6, 0.4],  # GB gets slightly more weight
)
model.fit(X_train, y_train)

# ── Evaluate ───────────────────────────────────────────────────
y_pred = model.predict(X_test)
y_prob = model.predict_proba(X_test)[:, 1]

auc       = roc_auc_score(y_test, y_prob)
precision = precision_score(y_test, y_pred)
recall    = recall_score(y_test, y_pred)
f1        = f1_score(y_test, y_pred)
cv        = cross_val_score(model, X, y, cv=StratifiedKFold(5), scoring="roc_auc")

print(f"\n-- Model Performance (Ensemble GB+RF) -----")
print(f"  Precision : {precision:.4f}  (target >= 0.88)")
print(f"  Recall    : {recall:.4f}  (target >= 0.84)")
print(f"  F1 Score  : {f1:.4f}  (target >= 0.86)")
print(f"  AUC-ROC   : {auc:.4f}  (target >= 0.92)")
print(f"  5-Fold CV AUC: {cv.mean():.4f} +/- {cv.std():.4f}")
print(f"\n{classification_report(y_test, y_pred, target_names=['Retained','Dropout'])}")

# ── Feature Importances (from RF sub-model) ───────────────────
rf_model = model.named_estimators_["rf"]
importances = rf_model.feature_importances_
feat_imp = sorted(zip(FEATURES, importances), key=lambda x: x[1], reverse=True)
print("-- Top Feature Importances ----------------")
for feat, imp in feat_imp:
    bar = "#" * int(imp * 200)
    print(f"  {FEATURE_LABELS[feat]:35s} {imp:.4f}  {bar}")

# ── Risk scoring ───────────────────────────────────────────────
def get_risk_tier(prob):
    if   prob >= 0.70: return "Critical"
    elif prob >= 0.50: return "High"
    elif prob >= 0.30: return "Medium"
    return "Low"

# Apply feature engineering to full dataset for scoring
df_enc = df.copy()
df_enc["gender_enc"] = le.transform(df["gender"])
probs          = model.predict_proba(df_enc[FEATURES])[:, 1]
df["risk_score"] = (probs * 100).round(1)
df["risk_tier"]  = [get_risk_tier(p) for p in probs]

# ── Save artifacts ─────────────────────────────────────────────
df.to_csv(os.path.join(OUT_D, "students_scored.csv"), index=False)
joblib.dump(model, os.path.join(OUT_M, "model.pkl"))
joblib.dump(le,    os.path.join(OUT_M, "label_encoder.pkl"))

meta = {
    "model_version": "v3.0.0",
    "algorithm": "Ensemble: GradientBoosting (400 trees) + RandomForest (500 trees), Soft Voting",
    "features": FEATURES,
    "feature_labels": FEATURE_LABELS,
    "metrics": {
        "precision":   round(precision, 4),
        "recall":      round(recall, 4),
        "f1":          round(f1, 4),
        "auc_roc":     round(auc, 4),
        "cv_auc_mean": round(cv.mean(), 4),
        "cv_auc_std":  round(cv.std(), 4),
    },
    "feature_importance": {
        FEATURE_LABELS[f]: round(float(i), 4) for f, i in feat_imp
    },
    "risk_tiers": {
        "Critical": ">=70%", "High": "50-69%", "Medium": "30-49%", "Low": "<30%"
    },
    "train_size": len(X_train),
    "test_size":  len(X_test),
}
with open(os.path.join(OUT_M, "model_meta.json"), "w") as fh:
    json.dump(meta, fh, indent=2)

print(f"\n[OK] Ensemble model saved to backend/ml/model.pkl")
print(f"     Scored data saved to backend/data/students_scored.csv")
print(f"\nRisk distribution:\n{df['risk_tier'].value_counts()}")
