import pandas as pd
import numpy as np
import joblib
import json
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (
    classification_report, roc_auc_score,
    confusion_matrix, precision_score, recall_score, f1_score
)

# ── Load data ──────────────────────────────────────────────────────────────────
df = pd.read_csv("/home/claude/dropout_system/data/students.csv")
print(f"Dataset: {df.shape[0]} students, dropout rate={df['dropped_out'].mean()*100:.1f}%")

# ── Feature engineering ────────────────────────────────────────────────────────
le = LabelEncoder()
df["gender_enc"] = le.fit_transform(df["gender"])

FEATURES = [
    "gender_enc", "age", "first_gen_student",
    "gpa", "backlogs", "assignment_submission_rate",
    "exam_attendance", "class_attendance",
    "lms_logins_per_week", "library_visits_per_month",
    "extracurricular", "fee_paid_on_time", "scholarship",
    "distance_km", "wellbeing_score", "counsellor_sessions"
]
FEATURE_LABELS = {
    "gender_enc": "Gender",
    "age": "Age",
    "first_gen_student": "First-Gen Student",
    "gpa": "GPA",
    "backlogs": "Backlogs",
    "assignment_submission_rate": "Assignment Submission %",
    "exam_attendance": "Exam Attendance %",
    "class_attendance": "Class Attendance %",
    "lms_logins_per_week": "LMS Logins/Week",
    "library_visits_per_month": "Library Visits/Month",
    "extracurricular": "Extracurricular",
    "fee_paid_on_time": "Fee Paid on Time",
    "scholarship": "Scholarship",
    "distance_km": "Distance (km)",
    "wellbeing_score": "Wellbeing Score",
    "counsellor_sessions": "Counsellor Sessions",
}

X = df[FEATURES]
y = df["dropped_out"]

# ── Train/test split (temporal-style: last 20% as test) ───────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
print(f"Train: {len(X_train)} | Test: {len(X_test)}")

# ── Train model ────────────────────────────────────────────────────────────────
model = RandomForestClassifier(
    n_estimators=200,
    max_depth=8,
    min_samples_split=10,
    class_weight="balanced",  # handles class imbalance
    random_state=42,
    n_jobs=-1
)
model.fit(X_train, y_train)

# ── Evaluate ───────────────────────────────────────────────────────────────────
y_pred = model.predict(X_test)
y_prob = model.predict_proba(X_test)[:, 1]

auc = roc_auc_score(y_test, y_prob)
precision = precision_score(y_test, y_pred)
recall = recall_score(y_test, y_pred)
f1 = f1_score(y_test, y_pred)
cv_scores = cross_val_score(model, X, y, cv=5, scoring="roc_auc")

print(f"\n── Model Performance ──")
print(f"AUC-ROC:   {auc:.4f}")
print(f"Precision: {precision:.4f}")
print(f"Recall:    {recall:.4f}")
print(f"F1 Score:  {f1:.4f}")
print(f"CV AUC (5-fold): {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")
print(f"\n{classification_report(y_test, y_pred, target_names=['Retained','Dropout'])}")

# ── Feature importance (as SHAP-style explanation) ────────────────────────────
importances = model.feature_importances_
feat_imp = sorted(
    zip(FEATURES, importances),
    key=lambda x: x[1], reverse=True
)
print("── Top Feature Importances ──")
for feat, imp in feat_imp:
    print(f"  {FEATURE_LABELS[feat]:35s} {imp:.4f}")

# ── Risk scoring function ──────────────────────────────────────────────────────
def get_risk_tier(prob):
    if prob >= 0.70: return "Critical"
    elif prob >= 0.50: return "High"
    elif prob >= 0.30: return "Medium"
    return "Low"

def get_top_factors(student_series, n=3):
    """Returns top N risk-contributing features for a student."""
    vals = student_series[FEATURES].values.reshape(1, -1)
    # Use tree-based feature contribution estimate
    proba = model.predict_proba(vals)[0][1]
    # Rank features by importance weighted by how far student deviates
    col_means = X_train.mean()
    col_stds = X_train.std().replace(0, 1)
    
    factors = []
    for feat, imp in feat_imp:
        val = student_series[feat]
        mean = col_means[feat]
        std = col_stds[feat]
        z = (val - mean) / std
        # Negative z-score for good features = bad sign; positive for bad features
        bad_features = ["backlogs", "distance_km", "first_gen_student", "age"]
        good_features = [f for f in FEATURES if f not in bad_features]
        direction = -1 if feat in good_features else 1
        risk_contribution = imp * direction * z
        factors.append((FEATURE_LABELS[feat], risk_contribution, val))
    
    factors.sort(key=lambda x: x[1])  # most negative = highest risk
    top = factors[:n]
    return [{"factor": f, "value": round(float(v), 2)} for f, _, v in top]

# ── Score all students and save ────────────────────────────────────────────────
df_enc = df.copy()
df_enc["gender_enc"] = le.transform(df["gender"])
probs = model.predict_proba(df_enc[FEATURES])[:, 1]
df["risk_score"] = (probs * 100).round(1)
df["risk_tier"] = [get_risk_tier(p) for p in probs]

# Save scored dataset
df.to_csv("/home/claude/dropout_system/data/students_scored.csv", index=False)

# Save model artifacts
joblib.dump(model, "/home/claude/dropout_system/ml/model.pkl")
joblib.dump(le, "/home/claude/dropout_system/ml/label_encoder.pkl")

# Save metadata
meta = {
    "features": FEATURES,
    "feature_labels": FEATURE_LABELS,
    "metrics": {
        "auc_roc": round(auc, 4),
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1": round(f1, 4),
        "cv_auc_mean": round(cv_scores.mean(), 4),
    },
    "feature_importance": {FEATURE_LABELS[f]: round(float(i), 4) for f, i in feat_imp},
    "risk_tiers": {"Critical": "≥70%", "High": "50-69%", "Medium": "30-49%", "Low": "<30%"}
}
with open("/home/claude/dropout_system/ml/model_meta.json", "w") as f:
    json.dump(meta, f, indent=2)

print("\n✅ Model saved to ml/model.pkl")
print(f"Risk distribution:\n{df['risk_tier'].value_counts()}")
