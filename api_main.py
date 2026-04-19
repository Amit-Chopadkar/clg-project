"""
Student Dropout Prediction - FastAPI Backend
Run: uvicorn api.main:app --reload --port 8000
"""

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import pandas as pd
import numpy as np
import joblib
import json
import random
from datetime import datetime, timedelta

app = FastAPI(title="Student Dropout Prediction API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Load model artifacts ───────────────────────────────────────────────────────
model = joblib.load("/home/claude/dropout_system/ml/model.pkl")
le = joblib.load("/home/claude/dropout_system/ml/label_encoder.pkl")
with open("/home/claude/dropout_system/ml/model_meta.json") as f:
    meta = json.load(f)

df_all = pd.read_csv("/home/claude/dropout_system/data/students_scored.csv")
FEATURES = meta["features"]
FEATURE_LABELS = meta["feature_labels"]

# ── Mock counselling session log (in-memory) ───────────────────────────────────
sessions_db = []
notes_db = {}

# Pre-populate some sessions
random.seed(42)
for i in range(20):
    sid = f"STU{str(random.randint(1,50)).zfill(4)}"
    sessions_db.append({
        "id": i + 1,
        "student_id": sid,
        "counsellor": "Dr. Priya Sharma",
        "date": (datetime.now() - timedelta(days=random.randint(1, 60))).strftime("%Y-%m-%d"),
        "status": random.choice(["Completed", "Completed", "Scheduled"]),
        "notes": random.choice([
            "Student is struggling with backlogs. Referred to academic support.",
            "Discussed fee waiver options. Student more confident.",
            "Attendance issue due to family situation. Granted exemption.",
            "Improving after intervention. Following up next week.",
        ])
    })

# ── Helpers ───────────────────────────────────────────────────────────────────
def encode_student(row):
    row = row.copy()
    row["gender_enc"] = 1 if row.get("gender", "Male") == "Female" else 0
    return [row.get(f, 0) for f in FEATURES]

def get_top_risk_factors(student_row, n=3):
    col_means = df_all[FEATURES].mean()
    col_stds = df_all[FEATURES].std().replace(0, 1)
    feat_imp = meta["feature_importance"]
    bad_features = ["backlogs", "distance_km", "first_gen_student"]

    factors = []
    for feat in FEATURES:
        label = FEATURE_LABELS[feat]
        val = student_row.get(feat, col_means[feat])
        mean = col_means[feat]
        std = col_stds[feat]
        z = (val - mean) / std
        imp = feat_imp.get(label, 0)
        direction = 1 if feat in bad_features else -1
        score = imp * direction * z
        factors.append({"factor": label, "value": round(float(val), 2), "risk_score": score})

    factors.sort(key=lambda x: x["risk_score"])
    return [{"factor": f["factor"], "value": f["value"]} for f in factors[:n]]

def get_ai_suggestions(student, risk_tier):
    """Rule-based AI intervention suggestions."""
    suggestions = []
    s = student

    if float(s.get("class_attendance", 100)) < 65:
        suggestions.append("Schedule attendance review meeting — student is below 65% threshold.")
    if int(s.get("backlogs", 0)) >= 2:
        suggestions.append("Refer to academic remedial cell for backlog clearance plan.")
    if float(s.get("gpa", 10)) < 5.0:
        suggestions.append("Arrange peer tutoring and extra academic sessions.")
    if int(s.get("fee_paid_on_time", 1)) == 0:
        suggestions.append("Explore scholarship or fee instalment scheme with finance office.")
    if float(s.get("wellbeing_score", 10)) < 5:
        suggestions.append("Conduct mental health check-in; refer to college counsellor or psychologist.")
    if int(s.get("first_gen_student", 0)) == 1:
        suggestions.append("Connect with first-generation student mentorship programme.")
    if float(s.get("lms_logins_per_week", 10)) < 2:
        suggestions.append("Check digital access barriers — low LMS activity may indicate disengagement.")

    if not suggestions:
        suggestions.append("Student appears stable. Schedule a routine check-in within 30 days.")

    if risk_tier in ["Critical", "High"]:
        suggestions.insert(0, "PRIORITY: Contact student within 48 hours for urgent counselling session.")

    return suggestions[:4]

# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"message": "Student Dropout Prediction API", "version": "1.0.0"}

@app.get("/api/stats")
def get_stats():
    """Dashboard summary stats."""
    total = len(df_all)
    at_risk = len(df_all[df_all["risk_tier"].isin(["High", "Critical"])])
    critical = len(df_all[df_all["risk_tier"] == "Critical"])
    dropout_rate = round(df_all["dropped_out"].mean() * 100, 1)
    avg_risk = round(df_all["risk_score"].mean(), 1)

    tier_dist = df_all["risk_tier"].value_counts().to_dict()
    dept_mock = {
        "Computer Science": {"total": 420, "at_risk": 38},
        "Mechanical Eng.": {"total": 380, "at_risk": 52},
        "Civil Eng.": {"total": 290, "at_risk": 41},
        "Electronics": {"total": 350, "at_risk": 29},
        "MBA": {"total": 260, "at_risk": 18},
    }
    return {
        "total_students": total,
        "at_risk_count": at_risk,
        "critical_count": critical,
        "dropout_rate": dropout_rate,
        "avg_risk_score": avg_risk,
        "risk_distribution": tier_dist,
        "dept_breakdown": dept_mock,
        "model_metrics": meta["metrics"],
        "sessions_this_month": len([s for s in sessions_db if s["status"] == "Completed"]),
    }

@app.get("/api/students")
def list_students(
    risk_tier: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    sort_by: str = "risk_score",
):
    df = df_all.copy()
    if risk_tier and risk_tier != "All":
        df = df[df["risk_tier"] == risk_tier]
    if search:
        df = df[df["student_id"].str.contains(search, case=False)]
    df = df.sort_values(sort_by, ascending=False)
    total = len(df)
    start = (page - 1) * limit
    chunk = df.iloc[start: start + limit]

    students = []
    for _, row in chunk.iterrows():
        students.append({
            "student_id": row["student_id"],
            "gender": row["gender"],
            "age": int(row["age"]),
            "gpa": round(float(row["gpa"]), 2),
            "class_attendance": round(float(row["class_attendance"]), 1),
            "backlogs": int(row["backlogs"]),
            "risk_score": round(float(row["risk_score"]), 1),
            "risk_tier": row["risk_tier"],
            "fee_paid_on_time": bool(row["fee_paid_on_time"]),
            "wellbeing_score": round(float(row["wellbeing_score"]), 1),
        })
    return {"total": total, "page": page, "limit": limit, "students": students}

@app.get("/api/students/{student_id}")
def get_student(student_id: str):
    row = df_all[df_all["student_id"] == student_id]
    if row.empty:
        raise HTTPException(status_code=404, detail="Student not found")
    s = row.iloc[0].to_dict()

    risk_factors = get_top_risk_factors(s, n=3)
    suggestions = get_ai_suggestions(s, s["risk_tier"])
    student_sessions = [x for x in sessions_db if x["student_id"] == student_id]

    return {
        "student_id": s["student_id"],
        "gender": s["gender"],
        "age": int(s["age"]),
        "first_gen_student": bool(s["first_gen_student"]),
        "gpa": round(float(s["gpa"]), 2),
        "backlogs": int(s["backlogs"]),
        "class_attendance": round(float(s["class_attendance"]), 1),
        "exam_attendance": round(float(s["exam_attendance"]), 1),
        "assignment_submission_rate": round(float(s["assignment_submission_rate"]), 1),
        "lms_logins_per_week": round(float(s["lms_logins_per_week"]), 1),
        "library_visits_per_month": round(float(s["library_visits_per_month"]), 1),
        "extracurricular": bool(s["extracurricular"]),
        "fee_paid_on_time": bool(s["fee_paid_on_time"]),
        "scholarship": bool(s["scholarship"]),
        "distance_km": round(float(s["distance_km"]), 1),
        "wellbeing_score": round(float(s["wellbeing_score"]), 1),
        "counsellor_sessions": int(s["counsellor_sessions"]),
        "risk_score": round(float(s["risk_score"]), 1),
        "risk_tier": s["risk_tier"],
        "dropped_out": bool(s["dropped_out"]),
        "top_risk_factors": risk_factors,
        "ai_suggestions": suggestions,
        "sessions": student_sessions,
    }

class PredictRequest(BaseModel):
    gender: str = "Male"
    age: int = 19
    first_gen_student: int = 0
    gpa: float = 7.0
    backlogs: int = 0
    assignment_submission_rate: float = 80.0
    exam_attendance: float = 80.0
    class_attendance: float = 80.0
    lms_logins_per_week: float = 5.0
    library_visits_per_month: float = 3.0
    extracurricular: int = 1
    fee_paid_on_time: int = 1
    scholarship: int = 0
    distance_km: float = 10.0
    wellbeing_score: float = 7.0
    counsellor_sessions: int = 0

@app.post("/api/predict")
def predict(req: PredictRequest):
    """Predict dropout risk for a new student input."""
    data = req.dict()
    data["gender_enc"] = 1 if data["gender"] == "Female" else 0
    features = [data.get(f, 0) for f in FEATURES]
    prob = model.predict_proba([features])[0][1]
    risk_score = round(prob * 100, 1)

    if prob >= 0.70: tier = "Critical"
    elif prob >= 0.50: tier = "High"
    elif prob >= 0.30: tier = "Medium"
    else: tier = "Low"

    suggestions = get_ai_suggestions(data, tier)
    return {
        "risk_score": risk_score,
        "risk_tier": tier,
        "dropout_probability": round(float(prob), 4),
        "ai_suggestions": suggestions,
    }

class SessionNote(BaseModel):
    student_id: str
    counsellor: str
    notes: str
    status: str = "Completed"

@app.post("/api/sessions")
def add_session(session: SessionNote):
    new_session = {
        "id": len(sessions_db) + 1,
        "student_id": session.student_id,
        "counsellor": session.counsellor,
        "date": datetime.now().strftime("%Y-%m-%d"),
        "status": session.status,
        "notes": session.notes,
    }
    sessions_db.append(new_session)
    return {"message": "Session logged", "session": new_session}

@app.get("/api/model/info")
def model_info():
    return meta

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
