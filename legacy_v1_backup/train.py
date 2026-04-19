"""
Student Dropout Risk - ML Training Pipeline
Model: Random Forest (primary) + Logistic Regression (baseline)
Outputs: trained model, scaler, feature importances, evaluation report
"""
import numpy as np
import pandas as pd
import joblib
import json
import os
import sys
import warnings
warnings.filterwarnings('ignore')

from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.metrics import (
    classification_report, confusion_matrix,
    roc_auc_score, average_precision_score,
    precision_score, recall_score, f1_score
)

# ── Paths ──────────────────────────────────────────────────────────────────────
BASE = os.path.dirname(os.path.abspath(__file__))
DATA_PATH   = os.path.join(BASE, '../data/students.csv')
MODEL_DIR   = os.path.join(BASE, '../models')
os.makedirs(MODEL_DIR, exist_ok=True)

# ── Feature config ─────────────────────────────────────────────────────────────
CATEGORICAL = ['gender', 'branch', 'family_income_band']
NUMERIC = [
    'age', 'year_of_study', 'first_gen_student',
    'gpa', 'backlogs', 'attendance_pct',
    'assignments_submitted_pct', 'internal_marks_avg',
    'library_visits_per_month', 'lms_logins_per_week',
    'club_participation', 'disciplinary_incidents',
    'scholarship_holder', 'fee_dues', 'part_time_job',
    'commute_hours_per_day', 'stress_score',
    'counselling_sessions', 'peer_support_score', 'mental_health_flag'
]
TARGET = 'dropout'

FEATURE_GROUPS = {
    'Academic':       ['gpa', 'backlogs', 'attendance_pct', 'assignments_submitted_pct', 'internal_marks_avg'],
    'Behavioural':    ['library_visits_per_month', 'lms_logins_per_week', 'club_participation', 'disciplinary_incidents'],
    'Socioeconomic':  ['family_income_band', 'scholarship_holder', 'fee_dues', 'part_time_job', 'commute_hours_per_day', 'first_gen_student'],
    'Psychosocial':   ['stress_score', 'counselling_sessions', 'peer_support_score', 'mental_health_flag'],
    'Demographic':    ['age', 'gender', 'branch', 'year_of_study'],
}


def load_and_prepare(path):
    df = pd.read_csv(path)
    print(f"[✓] Loaded {len(df)} records | Dropout rate: {df[TARGET].mean()*100:.1f}%")

    # Encode categoricals
    encoders = {}
    for col in CATEGORICAL:
        le = LabelEncoder()
        df[col] = le.fit_transform(df[col].astype(str))
        encoders[col] = le

    feature_cols = NUMERIC + CATEGORICAL
    X = df[feature_cols]
    y = df[TARGET]

    # Scale
    scaler = StandardScaler()
    X_scaled = pd.DataFrame(scaler.fit_transform(X), columns=feature_cols)

    return X_scaled, y, scaler, encoders, feature_cols


def train_and_evaluate(X, y, feature_cols):
    # Temporal-style split: last 20% as test (simulates future students)
    split_idx = int(len(X) * 0.80)
    X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
    y_train, y_test = y.iloc[:split_idx], y.iloc[split_idx:]

    print(f"\n[✓] Train: {len(X_train)} | Test: {len(X_test)}")

    # ── Models ──
    models = {
        'Random Forest': RandomForestClassifier(
            n_estimators=300, max_depth=12, min_samples_leaf=5,
            class_weight='balanced', random_state=42, n_jobs=-1
        ),
        'Gradient Boosting': GradientBoostingClassifier(
            n_estimators=200, max_depth=5, learning_rate=0.05,
            subsample=0.8, random_state=42
        ),
        'Logistic Regression': LogisticRegression(
            C=0.5, class_weight='balanced', max_iter=1000, random_state=42
        ),
    }

    results = {}
    best_auc = 0
    best_model = None
    best_name = ''

    for name, model in models.items():
        model.fit(X_train, y_train)
        proba = model.predict_proba(X_test)[:, 1]
        pred  = model.predict(X_test)

        auc  = roc_auc_score(y_test, proba)
        ap   = average_precision_score(y_test, proba)
        prec = precision_score(y_test, pred)
        rec  = recall_score(y_test, pred)
        f1   = f1_score(y_test, pred)

        results[name] = {
            'auc_roc': round(auc, 4),
            'avg_precision': round(ap, 4),
            'precision': round(prec, 4),
            'recall': round(rec, 4),
            'f1': round(f1, 4),
        }
        print(f"\n  {name}")
        print(f"    AUC-ROC    : {auc:.4f}")
        print(f"    Precision  : {prec:.4f}")
        print(f"    Recall     : {rec:.4f}")
        print(f"    F1         : {f1:.4f}")

        if auc > best_auc:
            best_auc = auc
            best_model = model
            best_name = name

    print(f"\n[★] Best model: {best_name} (AUC-ROC={best_auc:.4f})")

    # ── Cross-validation on best ──
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(best_model, X, y, cv=cv, scoring='roc_auc')
    print(f"\n[✓] 5-Fold CV AUC: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

    # ── Feature importances ──
    if hasattr(best_model, 'feature_importances_'):
        fi = pd.Series(best_model.feature_importances_, index=feature_cols)
        fi = fi.sort_values(ascending=False)
    else:
        fi = pd.Series(np.abs(best_model.coef_[0]), index=feature_cols)
        fi = fi.sort_values(ascending=False)

    print("\n[✓] Top 10 Feature Importances:")
    for feat, val in fi.head(10).items():
        bar = '█' * int(val * 100)
        print(f"    {feat:<35} {val:.4f} {bar}")

    # ── Confusion matrix ──
    proba_test = best_model.predict_proba(X_test)[:, 1]
    pred_test  = best_model.predict(X_test)
    cm = confusion_matrix(y_test, pred_test)
    print(f"\n[✓] Confusion Matrix:\n{cm}")

    # Assign feature groups to importances
    fi_with_group = []
    for feat, imp in fi.items():
        group = 'Other'
        for grp, feats in FEATURE_GROUPS.items():
            if feat in feats:
                group = grp
                break
        fi_with_group.append({'feature': feat, 'importance': round(float(imp), 5), 'group': group})

    report = {
        'model_name': best_name,
        'model_version': '1.0.0',
        'train_size': len(X_train),
        'test_size': len(X_test),
        'cv_auc_mean': round(float(cv_scores.mean()), 4),
        'cv_auc_std': round(float(cv_scores.std()), 4),
        'all_models': results,
        'feature_importances': fi_with_group,
        'confusion_matrix': cm.tolist(),
        'threshold': 0.5,
    }

    return best_model, report


def main():
    print("=" * 60)
    print("  Student Dropout Risk — ML Training Pipeline")
    print("=" * 60)

    X, y, scaler, encoders, feature_cols = load_and_prepare(DATA_PATH)
    model, report = train_and_evaluate(X, y, feature_cols)

    # Save artifacts
    joblib.dump(model,    os.path.join(MODEL_DIR, 'dropout_model.pkl'))
    joblib.dump(scaler,   os.path.join(MODEL_DIR, 'scaler.pkl'))
    joblib.dump(encoders, os.path.join(MODEL_DIR, 'encoders.pkl'))
    joblib.dump(feature_cols, os.path.join(MODEL_DIR, 'feature_cols.pkl'))

    with open(os.path.join(MODEL_DIR, 'model_report.json'), 'w') as f:
        json.dump(report, f, indent=2)

    print(f"\n[✓] All artifacts saved to {MODEL_DIR}/")
    print("\n✅ Training complete!")
    return report


if __name__ == '__main__':
    main()
