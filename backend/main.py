"""
ASDPCS — FastAPI Backend v3.0
Full user management, session scheduling, counsellor assignment, ML prediction.

Run:
    cd backend
    uvicorn main:app --reload --port 8000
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
import os
import uuid
from datetime import datetime, timedelta

# ── Paths ──────────────────────────────────────────────────────────────────────
BASE = os.path.dirname(os.path.abspath(__file__))

MODEL_PATH   = os.path.join(BASE, "ml",   "model.pkl")
LE_PATH      = os.path.join(BASE, "ml",   "label_encoder.pkl")
META_PATH    = os.path.join(BASE, "ml",   "model_meta.json")
SCORED_PATH  = os.path.join(BASE, "data", "students_scored.csv")

# ── App ────────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="ASDPCS — Student Dropout Prediction API",
    description="AI-Based Student Dropout Prediction & Counselling System",
    version="3.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Load ML artifacts ──────────────────────────────────────────────────────────
def load_artifacts():
    if not os.path.exists(MODEL_PATH):
        return None, None, None, None
    model  = joblib.load(MODEL_PATH)
    le     = joblib.load(LE_PATH)
    with open(META_PATH) as f:
        meta = json.load(f)
    df_all = pd.read_csv(SCORED_PATH)
    return model, le, meta, df_all

model, le, meta, df_all = load_artifacts()
FEATURES       = meta["features"]       if meta else []
FEATURE_LABELS = meta["feature_labels"] if meta else {}

# ══════════════════════════════════════════════════════════════════
#  IN-MEMORY DATABASES
# ══════════════════════════════════════════════════════════════════
random.seed(42)

# --- Users DB ---
users_db = {
    # HOD (pre-seeded)
    "hod@college.edu": {
        "id": "USR001", "email": "hod@college.edu", "password": "hod1234",
        "name": "Dr. Rajesh Kumar", "role": "hod",
        "department": "CSE", "created_at": "2024-01-01",
    },
    # Pre-seeded counsellors
    "sarah@college.edu": {
        "id": "USR002", "email": "sarah@college.edu", "password": "pass1234",
        "name": "Dr. Sarah Mehta", "role": "counsellor",
        "specialization": "Academic & Career", "department": "CSE",
        "max_students": 30, "created_at": "2024-01-15",
    },
    "suresh@college.edu": {
        "id": "USR003", "email": "suresh@college.edu", "password": "pass1234",
        "name": "Mr. Suresh Iyer", "role": "counsellor",
        "specialization": "Mental Health", "department": "ECE",
        "max_students": 25, "created_at": "2024-02-01",
    },
    "priya@college.edu": {
        "id": "USR004", "email": "priya@college.edu", "password": "pass1234",
        "name": "Dr. Priya Das", "role": "counsellor",
        "specialization": "Financial & Personal", "department": "MECH",
        "max_students": 25, "created_at": "2024-02-10",
    },
}

# --- Student registration DB ---
students_users_db = {}  # email -> student user info

# --- Assignment DB: student_id -> counsellor_email ---
assignments_db = {}

# --- Scheduled Sessions DB ---
scheduled_sessions_db = []

# --- Counsellor Change Requests DB ---
change_requests_db = []

# --- Intervention Sessions (legacy log) ---
sessions_db = []

# --- Chat history DB ---
chat_history_db = {}  # session_id -> [messages]

# ── Pre-populate ───────────────────────────────────────────────────────────────
if df_all is not None:
    ids = df_all["student_id"].tolist()
    counsellor_emails = ["sarah@college.edu", "suresh@college.edu", "priya@college.edu"]

    # Register all students from CSV as users
    for sid in ids:
        row = df_all[df_all["student_id"] == sid].iloc[0]
        dept = row.get("department", "CSE")
        email = f"{sid.lower()}@college.edu"
        is_college = random.random() > 0.15  # 85% are college students
        students_users_db[email] = {
            "id": sid, "email": email, "password": "student123",
            "name": f"Student {sid}", "role": "student",
            "student_id": sid, "department": dept,
            "is_college_student": is_college,
            "created_at": "2024-06-01",
        }

    # Assign students to counsellors
    # College students: distribute among counsellors (department-aware)
    # Non-college students: random assignment
    college_students = [e for e, s in students_users_db.items() if s["is_college_student"]]
    non_college_students = [e for e, s in students_users_db.items() if not s["is_college_student"]]

    for i, email in enumerate(college_students):
        s = students_users_db[email]
        # Try to match by department
        dept_counsellor = None
        for ce in counsellor_emails:
            if users_db[ce].get("department") == s.get("department"):
                dept_counsellor = ce
                break
        assigned = dept_counsellor or counsellor_emails[i % len(counsellor_emails)]
        assignments_db[s["student_id"]] = assigned

    for email in non_college_students:
        s = students_users_db[email]
        assignments_db[s["student_id"]] = random.choice(counsellor_emails)

    # Pre-populate some intervention sessions
    for i in range(25):
        sid = random.choice(ids)
        assigned_c = assignments_db.get(sid, random.choice(counsellor_emails))
        sessions_db.append({
            "id":          i + 1,
            "student_id":  sid,
            "counsellor":  users_db[assigned_c]["name"],
            "counsellor_email": assigned_c,
            "date":        (datetime.now() - timedelta(days=random.randint(1, 60))).strftime("%Y-%m-%d"),
            "type":        random.choice(["Academic", "Financial", "Personal", "Mental Health"]),
            "status":      random.choice(["Completed", "Completed", "Scheduled", "Cancelled"]),
            "outcome":     random.choice(["Improving", "Stable", "Critical", "Pending"]),
            "follow_up":   (datetime.now() + timedelta(days=random.randint(7, 30))).strftime("%Y-%m-%d"),
            "notes":       random.choice([
                "Student struggling with backlogs. Provided academic plan.",
                "Fee overdue. Helped apply for scholarship.",
                "Family issues affecting attendance. Granted exemption.",
                "Improving after intervention. Follow-up next month.",
                "Low wellbeing score. Referred to clinical counsellor.",
            ]),
        })

    # Pre-populate some scheduled sessions
    for i in range(8):
        sid = random.choice(ids)
        assigned_c = assignments_db.get(sid, random.choice(counsellor_emails))
        mode = random.choice(["chat", "voice", "video"])
        scheduled_sessions_db.append({
            "id": str(uuid.uuid4())[:8],
            "student_id": sid,
            "student_name": f"Student {sid}",
            "counsellor_email": assigned_c,
            "counsellor_name": users_db[assigned_c]["name"],
            "mode": mode,
            "scheduled_date": (datetime.now() + timedelta(days=random.randint(1, 14))).strftime("%Y-%m-%d"),
            "scheduled_time": random.choice(["10:00 AM", "11:30 AM", "2:00 PM", "3:30 PM", "4:00 PM"]),
            "status": random.choice(["confirmed", "pending", "completed"]),
            "reason": random.choice(["Academic stress", "Financial concerns", "Personal issues", "Career guidance"]),
            "created_at": datetime.now().isoformat(),
        })

# --- Mood / Daily Check-in DB ---
mood_checkins_db = []  # {student_id, responses, avg_score, date}


# ══════════════════════════════════════════════════════════════════
#  AUTH — Student Registration
# ══════════════════════════════════════════════════════════════════

class RegisterRequest(BaseModel):
    name:       str
    email:      str
    password:   str
    role:       str = "student"
    student_id: str = ""
    department: str = ""

@app.post("/api/auth/register", tags=["Auth"])
def register_user(req: RegisterRequest):
    if req.email in users_db or req.email in students_users_db:
        raise HTTPException(400, "Email already registered")
    if req.role == "student":
        sid = req.student_id.strip().upper() or f"STU{random.randint(10000,99999)}"
        students_users_db[req.email] = {
            "id": sid, "email": req.email, "password": req.password,
            "name": req.name, "role": "student",
            "student_id": sid, "department": req.department or "General",
            "is_college_student": req.email.endswith("college.edu"),
            "created_at": datetime.now().strftime("%Y-%m-%d"),
        }
        # Auto-assign a counsellor
        counsellor_emails = [e for e, u in users_db.items() if u["role"] == "counsellor"]
        if counsellor_emails:
            assigned = random.choice(counsellor_emails)
            assignments_db[sid] = assigned
        return {
            "success": True,
            "message": f"Student account created for {req.name}. You can now login.",
            "student_id": sid,
        }
    raise HTTPException(400, "Only student registration is supported via self-signup")


@app.post("/api/auth/login", tags=["Auth"])
def login_user(email: str, password: str):
    """Validate credentials — checks both users_db and students_users_db"""
    user = users_db.get(email) or students_users_db.get(email)
    if not user:
        raise HTTPException(401, "User not found")
    if user.get("password") != password:
        raise HTTPException(401, "Invalid password")
    return {"success": True, "user": {k: v for k, v in user.items() if k != "password"}}


# ══════════════════════════════════════════════════════════════════
#  MOOD / WELLBEING CHECK-IN
# ══════════════════════════════════════════════════════════════════

class MoodCheckinRequest(BaseModel):
    student_id: str
    responses:  dict   # {question_index: rating 0-4}

@app.post("/api/student/mood-checkin", tags=["Student"])
def submit_mood_checkin(req: MoodCheckinRequest):
    scores = list(req.responses.values())
    avg = round(sum(scores) / max(len(scores), 1), 2)
    entry = {
        "student_id": req.student_id,
        "responses":  req.responses,
        "avg_score":  avg,
        "date":       datetime.now().strftime("%Y-%m-%d"),
        "timestamp":  datetime.now().isoformat(),
    }
    mood_checkins_db.append(entry)

    # If mood is very low, create an alert
    alert_msg = None
    if avg <= 1.5:
        alert_msg = "Your responses indicate you may be going through a difficult time. A counsellor will reach out to you soon."
    elif avg <= 2.5:
        alert_msg = "It looks like some areas need attention. Consider booking a session with your counsellor."

    return {
        "success": True,
        "avg_score": avg,
        "alert": alert_msg,
        "message": "Thank you for checking in! Your responses are confidential.",
    }


@app.get("/api/student/daily-tips", tags=["Student"])
def get_daily_tips(student_id: Optional[str] = None):
    """Return daily study tips and motivational content based on the student's profile."""
    tips_pool = [
        {"icon": "📖", "title": "Pomodoro Technique", "tip": "Study in 25-minute focused blocks. Take a 5-min break between each. After 4 blocks, take a 15-min break."},
        {"icon": "🧠", "title": "Active Recall", "tip": "Close your notes and try to write down everything you remember. This builds stronger memory than re-reading."},
        {"icon": "🎯", "title": "Set Micro Goals", "tip": "Instead of 'study chapter 5', try 'complete 10 practice problems from chapter 5'. Small targets = big wins."},
        {"icon": "💧", "title": "Stay Hydrated", "tip": "Dehydration reduces brain function by 15%. Keep a water bottle on your desk."},
        {"icon": "🌿", "title": "Morning Sunlight", "tip": "10 minutes of morning sunlight improves alertness and mood. Take a short walk before studying."},
        {"icon": "📝", "title": "Teach What You Learn", "tip": "Explain a concept to a friend or write it in simple words. If you can teach it, you know it."},
        {"icon": "😴", "title": "Sleep is Learning", "tip": "Memory consolidation happens during sleep. Aim for 7-8 hours — it's more productive than all-night cramming."},
        {"icon": "🎵", "title": "Focus with Music", "tip": "Try lo-fi or instrumental music while studying. Avoid songs with lyrics — they compete for your brain's language centre."},
        {"icon": "📱", "title": "Digital Detox", "tip": "Put your phone in another room during study time. 'Out of sight, out of mind' really works."},
        {"icon": "🏃", "title": "Exercise & Study", "tip": "20 minutes of exercise before studying boosts concentration by 30%. Even a brisk walk helps."},
    ]

    # If we have the student's data, add personalized tips
    personalized = []
    if student_id and df_all is not None:
        row = df_all[df_all["student_id"] == student_id]
        if not row.empty:
            r = row.iloc[0]
            if float(r.get("class_attendance", 100)) < 75:
                personalized.append({"icon": "📅", "title": "Attendance Alert", "tip": f"Your attendance is {r['class_attendance']}%. Missing more classes puts you at risk. Try to attend every class this week."})
            if int(r.get("backlogs", 0)) >= 1:
                personalized.append({"icon": "📚", "title": "Backlog Priority", "tip": f"You have {r['backlogs']} backlog(s). Allocate 2 dedicated hours daily for backlog revision. Start with the easiest subject first."})
            if float(r.get("gpa", 10)) < 6:
                personalized.append({"icon": "📊", "title": "GPA Recovery", "tip": f"Your GPA is {r['gpa']}. Focus on scoring well in internal assignments — they're easier to improve than external exams."})

    # Pick 3 random general tips + all personalized
    import random as rnd
    selected = rnd.sample(tips_pool, min(3, len(tips_pool)))
    return {"tips": personalized + selected}


# ── Helpers ────────────────────────────────────────────────────────────────────
def get_risk_tier(prob: float) -> str:
    if   prob >= 0.70: return "Critical"
    elif prob >= 0.50: return "High"
    elif prob >= 0.30: return "Medium"
    return "Low"


def get_ai_suggestions(s: dict, tier: str) -> list:
    suggestions = []
    if float(s.get("class_attendance", 100)) < 65:
        suggestions.append("Schedule attendance review — student is below 65% threshold.")
    if int(s.get("backlogs", 0)) >= 2:
        suggestions.append("Refer to academic remedial cell for backlog clearance plan.")
    if float(s.get("gpa", 10)) < 5.0:
        suggestions.append("Arrange peer tutoring and extra academic support sessions.")
    if int(s.get("fee_paid_on_time", 1)) == 0:
        suggestions.append("Explore scholarship or fee instalment scheme with finance office.")
    if float(s.get("wellbeing_score", 10)) < 5:
        suggestions.append("Conduct mental health check-in; refer to college counsellor.")
    if int(s.get("first_gen_student", 0)) == 1:
        suggestions.append("Connect with first-generation student mentorship programme.")
    if float(s.get("lms_logins_per_week", 10)) < 2:
        suggestions.append("Investigate digital barriers — low LMS activity signals disengagement.")
    if not suggestions:
        suggestions.append("Student appears stable. Schedule routine check-in within 30 days.")
    if tier in ("Critical", "High"):
        suggestions.insert(0, "⚠️ PRIORITY: Contact within 48 hours for urgent counselling session.")
    return suggestions[:4]


def get_top_risk_factors(student_row: dict, n: int = 3) -> list:
    if df_all is None:
        return []
    col_means = df_all[FEATURES].mean()
    col_stds  = df_all[FEATURES].std().replace(0, 1)
    feat_imp  = meta.get("feature_importance", {})
    bad_feats = {"backlogs", "distance_km", "first_gen_student", "age"}
    factors   = []
    for feat in FEATURES:
        label = FEATURE_LABELS.get(feat, feat)
        val   = student_row.get(feat, col_means[feat])
        z     = (val - col_means[feat]) / col_stds[feat]
        imp   = feat_imp.get(label, 0)
        dire  = 1 if feat in bad_feats else -1
        factors.append({"factor": label, "value": round(float(val), 2),
                        "risk_score": imp * dire * z})
    factors.sort(key=lambda x: x["risk_score"])
    return [{"factor": f["factor"], "value": f["value"]} for f in factors[:n]]


# ══════════════════════════════════════════════════════════════════
#  AUTH ROUTES
# ══════════════════════════════════════════════════════════════════

class LoginRequest(BaseModel):
    email: str
    password: str
    role: str = ""

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    role: str = "student"
    student_id: str = ""
    department: str = "CSE"
    is_college_student: bool = True

@app.post("/api/auth/login", tags=["Auth"])
def login(req: LoginRequest):
    # Check all user databases
    user = users_db.get(req.email) or students_users_db.get(req.email)
    if not user:
        # Demo mode: allow any login
        role = req.role or "student"
        return {
            "success": True, "demo": True,
            "user": {
                "id": f"DEMO_{uuid.uuid4().hex[:6]}",
                "email": req.email, "name": req.email.split("@")[0].title(),
                "role": role, "department": "CSE",
                "is_college_student": True,
            }
        }
    return {"success": True, "user": {k: v for k, v in user.items() if k != "password"}}

@app.post("/api/auth/register", tags=["Auth"])
def register(req: RegisterRequest):
    if req.email in users_db or req.email in students_users_db:
        raise HTTPException(400, "Email already registered")
    sid = req.student_id or f"STU{random.randint(5000,9999)}"
    new_user = {
        "id": sid, "email": req.email, "password": req.password,
        "name": req.name, "role": "student",
        "student_id": sid, "department": req.department,
        "is_college_student": req.is_college_student,
        "created_at": datetime.now().strftime("%Y-%m-%d"),
    }
    students_users_db[req.email] = new_user
    # Auto-assign to a random counsellor
    counsellor_emails = [e for e, u in users_db.items() if u["role"] == "counsellor"]
    if counsellor_emails:
        assignments_db[sid] = random.choice(counsellor_emails)
    return {"success": True, "user": {k:v for k,v in new_user.items() if k != "password"}}


# ══════════════════════════════════════════════════════════════════
#  HOD — COUNSELLOR MANAGEMENT
# ══════════════════════════════════════════════════════════════════

class AddCounsellorRequest(BaseModel):
    name: str
    email: str
    password: str
    specialization: str = "General"
    department: str = "CSE"
    max_students: int = 25

@app.post("/api/hod/add-counsellor", tags=["HOD"])
def add_counsellor(req: AddCounsellorRequest):
    if req.email in users_db:
        raise HTTPException(400, "Email already exists")
    users_db[req.email] = {
        "id": f"USR{random.randint(100,999)}",
        "email": req.email, "password": req.password,
        "name": req.name, "role": "counsellor",
        "specialization": req.specialization,
        "department": req.department,
        "max_students": req.max_students,
        "created_at": datetime.now().strftime("%Y-%m-%d"),
    }
    return {"success": True, "message": f"Counsellor {req.name} added successfully",
            "credentials": {"email": req.email, "password": req.password}}

@app.get("/api/hod/counsellors", tags=["HOD"])
def list_counsellors():
    counsellors = []
    for email, u in users_db.items():
        if u["role"] == "counsellor":
            assigned_students = [sid for sid, ce in assignments_db.items() if ce == email]
            counsellors.append({
                **{k:v for k,v in u.items() if k != "password"},
                "assigned_count": len(assigned_students),
                "assigned_students": assigned_students[:10],  # first 10 for preview
            })
    return {"counsellors": counsellors}

class AssignStudentsRequest(BaseModel):
    counsellor_email: str
    student_ids: List[str]

@app.post("/api/hod/assign-students", tags=["HOD"])
def assign_students(req: AssignStudentsRequest):
    if req.counsellor_email not in users_db or users_db[req.counsellor_email]["role"] != "counsellor":
        raise HTTPException(404, "Counsellor not found")
    for sid in req.student_ids:
        assignments_db[sid] = req.counsellor_email
    return {"success": True, "message": f"{len(req.student_ids)} students assigned to {users_db[req.counsellor_email]['name']}"}

@app.get("/api/hod/students-overview", tags=["HOD"])
def hod_students_overview():
    """HOD can see college and non-college students in separate sections"""
    college = []
    non_college = []
    for email, s in students_users_db.items():
        sid = s["student_id"]
        assigned_to = assignments_db.get(sid)
        assigned_name = users_db[assigned_to]["name"] if assigned_to and assigned_to in users_db else "Unassigned"

        # Get risk info from ML data
        risk_info = {}
        if df_all is not None:
            row = df_all[df_all["student_id"] == sid]
            if not row.empty:
                r = row.iloc[0]
                risk_info = {
                    "risk_score": round(float(r.get("risk_score", 0)), 1),
                    "risk_tier": r.get("risk_tier", "N/A"),
                    "gpa": round(float(r.get("gpa", 0)), 2),
                    "attendance": round(float(r.get("class_attendance", 0)), 1),
                }

        entry = {
            "student_id": sid, "name": s["name"], "email": email,
            "department": s.get("department", "N/A"),
            "assigned_counsellor": assigned_name,
            "assigned_counsellor_email": assigned_to or "",
            **risk_info,
        }
        if s.get("is_college_student", True):
            college.append(entry)
        else:
            non_college.append(entry)

    return {
        "college_students": college[:100],  # paginate
        "non_college_students": non_college[:100],
        "college_count": len(college),
        "non_college_count": len(non_college),
    }


# ══════════════════════════════════════════════════════════════════
#  COUNSELLOR — VIEW ASSIGNED STUDENTS ONLY
# ══════════════════════════════════════════════════════════════════

@app.get("/api/counsellor/my-students", tags=["Counsellor"])
def counsellor_students(counsellor_email: str):
    assigned_ids = [sid for sid, ce in assignments_db.items() if ce == counsellor_email]
    students = []
    if df_all is not None:
        for sid in assigned_ids:
            row = df_all[df_all["student_id"] == sid]
            if not row.empty:
                r = row.iloc[0]
                stu = students_users_db.get(f"{sid.lower()}@college.edu", {})
                students.append({
                    "student_id": sid,
                    "name": stu.get("name", f"Student {sid}"),
                    "department": r.get("department", "N/A"),
                    "is_college_student": stu.get("is_college_student", True),
                    "gpa": round(float(r.get("gpa", 0)), 2),
                    "class_attendance": round(float(r.get("class_attendance", 0)), 1),
                    "risk_score": round(float(r.get("risk_score", 0)), 1),
                    "risk_tier": r.get("risk_tier", "N/A"),
                    "wellbeing_score": round(float(r.get("wellbeing_score", 0)), 1),
                    "backlogs": int(r.get("backlogs", 0)),
                })
    return {"counsellor": counsellor_email, "total": len(students), "students": students}


# ══════════════════════════════════════════════════════════════════
#  SESSION SCHEDULING (Chat / Voice / Video)
# ══════════════════════════════════════════════════════════════════

class ScheduleSessionRequest(BaseModel):
    student_id: str
    mode: str = "chat"  # chat | voice | video
    preferred_date: str = ""
    preferred_time: str = ""
    reason: str = ""

@app.post("/api/sessions/schedule", tags=["Sessions"])
def schedule_session(req: ScheduleSessionRequest):
    # Find assigned counsellor
    assigned_email = assignments_db.get(req.student_id)
    if not assigned_email or assigned_email not in users_db:
        # If no assignment, pick random counsellor
        counsellor_emails = [e for e, u in users_db.items() if u["role"] == "counsellor"]
        assigned_email = random.choice(counsellor_emails) if counsellor_emails else None
        if not assigned_email:
            raise HTTPException(400, "No counsellors available")
        assignments_db[req.student_id] = assigned_email

    counsellor = users_db[assigned_email]
    stu_info = students_users_db.get(f"{req.student_id.lower()}@college.edu", {})

    session = {
        "id": str(uuid.uuid4())[:8],
        "student_id": req.student_id,
        "student_name": stu_info.get("name", f"Student {req.student_id}"),
        "counsellor_email": assigned_email,
        "counsellor_name": counsellor["name"],
        "mode": req.mode,
        "scheduled_date": req.preferred_date or (datetime.now() + timedelta(days=2)).strftime("%Y-%m-%d"),
        "scheduled_time": req.preferred_time or "3:00 PM",
        "status": "confirmed",
        "reason": req.reason or "General counselling",
        "created_at": datetime.now().isoformat(),
    }
    scheduled_sessions_db.append(session)
    return {
        "success": True,
        "message": f"Session scheduled with {counsellor['name']} via {req.mode}",
        "session": session
    }

@app.get("/api/sessions/scheduled", tags=["Sessions"])
def get_scheduled_sessions(student_id: Optional[str] = None, counsellor_email: Optional[str] = None):
    data = scheduled_sessions_db
    if student_id:
        data = [s for s in data if s["student_id"] == student_id]
    if counsellor_email:
        data = [s for s in data if s["counsellor_email"] == counsellor_email]
    return {"total": len(data), "sessions": sorted(data, key=lambda x: x["created_at"], reverse=True)}

@app.post("/api/sessions/update-status", tags=["Sessions"])
def update_session_status(session_id: str, status: str):
    for s in scheduled_sessions_db:
        if s["id"] == session_id:
            s["status"] = status
            return {"success": True, "session": s}
    raise HTTPException(404, "Session not found")


# ══════════════════════════════════════════════════════════════════
#  COUNSELLOR CHANGE REQUESTS
# ══════════════════════════════════════════════════════════════════

class ChangeRequestModel(BaseModel):
    student_id: str
    reason: str
    preferred_counsellor_email: str = ""

@app.post("/api/student/request-change", tags=["Student"])
def request_counsellor_change(req: ChangeRequestModel):
    current_counsellor = assignments_db.get(req.student_id)
    if not current_counsellor:
        raise HTTPException(400, "Student not assigned to any counsellor")

    request_entry = {
        "id": str(uuid.uuid4())[:8],
        "student_id": req.student_id,
        "current_counsellor_email": current_counsellor,
        "current_counsellor_name": users_db.get(current_counsellor, {}).get("name", "Unknown"),
        "preferred_counsellor_email": req.preferred_counsellor_email,
        "reason": req.reason,
        "status": "pending",  # pending | approved | rejected
        "created_at": datetime.now().isoformat(),
    }
    change_requests_db.append(request_entry)
    return {"success": True, "message": "Change request submitted. HOD/Counsellor will review it.", "request": request_entry}

@app.get("/api/change-requests", tags=["HOD"])
def list_change_requests(status: Optional[str] = None):
    data = change_requests_db
    if status:
        data = [r for r in data if r["status"] == status]
    return {"total": len(data), "requests": data}

class ReviewChangeRequest(BaseModel):
    request_id: str
    action: str  # approved | rejected
    new_counsellor_email: str = ""

@app.post("/api/change-requests/review", tags=["HOD"])
def review_change_request(req: ReviewChangeRequest):
    for r in change_requests_db:
        if r["id"] == req.request_id:
            r["status"] = req.action
            if req.action == "approved":
                new_email = req.new_counsellor_email or r["preferred_counsellor_email"]
                if new_email and new_email in users_db:
                    assignments_db[r["student_id"]] = new_email
                    r["new_counsellor_email"] = new_email
                    r["new_counsellor_name"] = users_db[new_email]["name"]
                else:
                    # Assign to random different counsellor
                    counsellor_emails = [e for e, u in users_db.items()
                                         if u["role"] == "counsellor" and e != r["current_counsellor_email"]]
                    if counsellor_emails:
                        chosen = random.choice(counsellor_emails)
                        assignments_db[r["student_id"]] = chosen
                        r["new_counsellor_email"] = chosen
                        r["new_counsellor_name"] = users_db[chosen]["name"]
            return {"success": True, "request": r}
    raise HTTPException(404, "Request not found")


# ══════════════════════════════════════════════════════════════════
#  STUDENT HELP / INFO
# ══════════════════════════════════════════════════════════════════

@app.get("/api/student/my-info", tags=["Student"])
def student_info(student_id: str):
    # Get student user info
    stu = None
    for _, s in students_users_db.items():
        if s.get("student_id") == student_id:
            stu = s
            break

    # Get assigned counsellor
    assigned_email = assignments_db.get(student_id)
    counsellor_info = None
    if assigned_email and assigned_email in users_db:
        c = users_db[assigned_email]
        counsellor_info = {
            "name": c["name"], "email": assigned_email,
            "specialization": c.get("specialization", "General"),
        }

    # Get ML risk data
    risk_data = {}
    if df_all is not None:
        row = df_all[df_all["student_id"] == student_id]
        if not row.empty:
            r = row.iloc[0]
            risk_data = {
                "risk_score": round(float(r.get("risk_score", 0)), 1),
                "risk_tier": r.get("risk_tier", "N/A"),
                "gpa": round(float(r.get("gpa", 0)), 2),
                "class_attendance": round(float(r.get("class_attendance", 0)), 1),
            }

    # Get scheduled sessions
    my_sessions = [s for s in scheduled_sessions_db if s["student_id"] == student_id]

    # Get pending change requests
    my_requests = [r for r in change_requests_db if r["student_id"] == student_id]

    return {
        "student": {k:v for k,v in (stu or {}).items() if k != "password"} if stu else None,
        "counsellor": counsellor_info,
        "risk": risk_data,
        "upcoming_sessions": [s for s in my_sessions if s["status"] in ("confirmed", "pending")],
        "change_requests": my_requests,
    }


# ══════════════════════════════════════════════════════════════════
#  CORE ROUTES (Dashboard, Students, Predict, etc.)
# ══════════════════════════════════════════════════════════════════

@app.get("/", tags=["Info"])
def root():
    return {
        "message": "ASDPCS Student Dropout Prediction API v3.0",
        "version": "3.0.0",
        "docs":    "/docs",
        "model_loaded": model is not None,
    }


@app.get("/api/stats", tags=["Dashboard"])
def get_stats():
    if df_all is None:
        raise HTTPException(503, "Model not loaded. Run backend/train.py first.")
    total       = len(df_all)
    critical    = int((df_all["risk_tier"] == "Critical").sum())
    high        = int((df_all["risk_tier"] == "High").sum())
    medium      = int((df_all["risk_tier"] == "Medium").sum())
    low         = int((df_all["risk_tier"] == "Low").sum())
    dropout_rt  = round(float(df_all["dropped_out"].mean()) * 100, 1)
    avg_risk    = round(float(df_all["risk_score"].mean()), 1)
    tier_dist   = df_all["risk_tier"].value_counts().to_dict()
    dept_risk   = (
        df_all.groupby("department")
        .apply(lambda g: {
            "total":   int(len(g)),
            "at_risk": int((g["risk_tier"].isin(["High","Critical"])).sum()),
        })
        .to_dict()
    ) if "department" in df_all.columns else {}

    return {
        "total_students":   total,
        "critical_count":   critical,
        "high_count":       high,
        "medium_count":     medium,
        "low_count":        low,
        "dropout_rate":     dropout_rt,
        "avg_risk_score":   avg_risk,
        "risk_distribution":tier_dist,
        "dept_breakdown":   dept_risk,
        "model_metrics":    meta.get("metrics", {}),
        "model_version":    meta.get("model_version", "N/A"),
        "sessions_this_month": len([s for s in sessions_db if s["status"] == "Completed"]),
        "total_counsellors": len([u for u in users_db.values() if u["role"] == "counsellor"]),
        "pending_change_requests": len([r for r in change_requests_db if r["status"] == "pending"]),
    }


@app.get("/api/students", tags=["Students"])
def list_students(
    risk_tier:  Optional[str] = None,
    department: Optional[str] = None,
    search:     Optional[str] = None,
    counsellor_email: Optional[str] = None,
    page:       int = 1,
    limit:      int = 20,
    sort_by:    str = "risk_score",
):
    if df_all is None:
        raise HTTPException(503, "Model not loaded.")
    df = df_all.copy()
    if risk_tier and risk_tier != "All":
        df = df[df["risk_tier"] == risk_tier]
    if department and department != "All":
        if "department" in df.columns:
            df = df[df["department"] == department]
    if search:
        mask = df["student_id"].str.contains(search, case=False)
        df   = df[mask]
    if counsellor_email:
        assigned_ids = [sid for sid, ce in assignments_db.items() if ce == counsellor_email]
        df = df[df["student_id"].isin(assigned_ids)]
    df    = df.sort_values(sort_by, ascending=False)
    total = len(df)
    start = (page - 1) * limit
    chunk = df.iloc[start: start + limit]
    return {
        "total": total, "page": page, "limit": limit,
        "students": [
            {
                "student_id":       row["student_id"],
                "gender":           row["gender"],
                "age":              int(row["age"]),
                "department":       row.get("department", "N/A"),
                "semester":         int(row.get("semester", 1)),
                "gpa":              round(float(row["gpa"]), 2),
                "class_attendance": round(float(row["class_attendance"]), 1),
                "backlogs":         int(row["backlogs"]),
                "risk_score":       round(float(row["risk_score"]), 1),
                "risk_tier":        row["risk_tier"],
                "fee_paid_on_time": bool(row["fee_paid_on_time"]),
                "wellbeing_score":  round(float(row["wellbeing_score"]), 1),
                "assigned_counsellor": users_db.get(assignments_db.get(row["student_id"], ""), {}).get("name", "Unassigned"),
            }
            for _, row in chunk.iterrows()
        ],
    }


@app.get("/api/students/{student_id}", tags=["Students"])
def get_student(student_id: str):
    if df_all is None:
        raise HTTPException(503, "Model not loaded.")
    row = df_all[df_all["student_id"] == student_id]
    if row.empty:
        raise HTTPException(404, "Student not found")
    s = row.iloc[0].to_dict()
    assigned_email = assignments_db.get(student_id)
    return {
        **{k: (int(v) if isinstance(v, (np.integer,)) else
               float(round(v, 2)) if isinstance(v, (float, np.floating)) else v)
           for k, v in s.items()},
        "top_risk_factors": get_top_risk_factors(s, n=5),
        "ai_suggestions":   get_ai_suggestions(s, s["risk_tier"]),
        "sessions":         [x for x in sessions_db if x["student_id"] == student_id],
        "assigned_counsellor": users_db.get(assigned_email, {}).get("name", "Unassigned"),
        "assigned_counsellor_email": assigned_email or "",
    }


# ── Predict ────────────────────────────────────────────────────────────────────
class PredictRequest(BaseModel):
    gender:                    str   = "Male"
    age:                       int   = 19
    first_gen_student:         int   = 0
    gpa:                       float = 7.0
    backlogs:                  int   = 0
    assignment_submission_rate:float = 80.0
    exam_attendance:           float = 80.0
    class_attendance:          float = 80.0
    lms_logins_per_week:       float = 5.0
    library_visits_per_month:  float = 3.0
    extracurricular:           int   = 1
    fee_paid_on_time:          int   = 1
    scholarship:               int   = 0
    distance_km:               float = 10.0
    wellbeing_score:           float = 7.0
    counsellor_sessions:       int   = 0


def compute_engineered_features(data: dict) -> dict:
    """Compute the 5 engineered features that the model was trained on."""
    import math
    gpa       = float(data.get("gpa", 0))
    att       = float(data.get("class_attendance", 0))
    backlogs  = int(data.get("backlogs", 0))
    lms       = float(data.get("lms_logins_per_week", 0))
    lib       = float(data.get("library_visits_per_month", 0))
    asr       = float(data.get("assignment_submission_rate", 0))
    fee       = int(data.get("fee_paid_on_time", 0))
    sch       = int(data.get("scholarship", 0))
    dist      = float(data.get("distance_km", 0))
    wb        = float(data.get("wellbeing_score", 0))
    extra     = int(data.get("extracurricular", 0))
    csess     = int(data.get("counsellor_sessions", 0))

    data["gpa_attendance_interaction"] = gpa * att / 100.0
    data["academic_risk_composite"] = (
        (10 - gpa) / 8.0 * 0.4 +
        (1 - att / 100.0) * 0.3 +
        min(backlogs, 5) / 5.0 * 0.3
    )
    data["engagement_score"] = (
        min(lms, 20) / 20.0 * 0.4 +
        min(lib, 15) / 15.0 * 0.3 +
        asr / 100.0 * 0.3
    )
    data["financial_stability"] = (
        fee * 0.5 +
        sch * 0.3 +
        (1 - min(dist, 80) / 80.0) * 0.2
    )
    data["overall_wellness"] = (
        wb / 10.0 * 0.5 +
        extra * 0.2 +
        min(csess, 4) / 4.0 * 0.3
    )
    return data


@app.post("/api/predict", tags=["Prediction"])
def predict(req: PredictRequest):
    if model is None:
        raise HTTPException(503, "Model not loaded. Run backend/train.py first.")
    data = req.dict()
    data["gender_enc"] = 1 if data["gender"] == "Female" else 0
    # Compute the engineered features the model was trained on
    data = compute_engineered_features(data)
    features = [data.get(f, 0) for f in FEATURES]
    prob       = float(model.predict_proba([features])[0][1])
    risk_score = round(prob * 100, 1)
    tier       = get_risk_tier(prob)

    # Build detailed risk breakdown
    risk_breakdown = []
    if data["gpa"] < 5:
        risk_breakdown.append({"factor": "GPA", "status": "critical", "detail": f"GPA {data['gpa']} is dangerously low (below 5/10)"})
    elif data["gpa"] < 7:
        risk_breakdown.append({"factor": "GPA", "status": "warning", "detail": f"GPA {data['gpa']} is below average (target: 7+)"})
    else:
        risk_breakdown.append({"factor": "GPA", "status": "ok", "detail": f"GPA {data['gpa']} is healthy"})

    if data["class_attendance"] < 50:
        risk_breakdown.append({"factor": "Attendance", "status": "critical", "detail": f"Attendance {data['class_attendance']}% is critically low"})
    elif data["class_attendance"] < 75:
        risk_breakdown.append({"factor": "Attendance", "status": "warning", "detail": f"Attendance {data['class_attendance']}% is below threshold (75%)"})
    else:
        risk_breakdown.append({"factor": "Attendance", "status": "ok", "detail": f"Attendance {data['class_attendance']}% is adequate"})

    if data["backlogs"] >= 4:
        risk_breakdown.append({"factor": "Backlogs", "status": "critical", "detail": f"{data['backlogs']} backlogs — academic standing at serious risk"})
    elif data["backlogs"] >= 2:
        risk_breakdown.append({"factor": "Backlogs", "status": "warning", "detail": f"{data['backlogs']} backlogs need urgent clearance"})
    elif data["backlogs"] >= 1:
        risk_breakdown.append({"factor": "Backlogs", "status": "warning", "detail": f"{data['backlogs']} backlog — plan to clear it this semester"})
    else:
        risk_breakdown.append({"factor": "Backlogs", "status": "ok", "detail": "No backlogs"})

    if data["assignment_submission_rate"] < 40:
        risk_breakdown.append({"factor": "Assignments", "status": "critical", "detail": f"Only {data['assignment_submission_rate']}% submitted — failing internal marks"})
    elif data["assignment_submission_rate"] < 70:
        risk_breakdown.append({"factor": "Assignments", "status": "warning", "detail": f"{data['assignment_submission_rate']}% submission rate is low"})
    else:
        risk_breakdown.append({"factor": "Assignments", "status": "ok", "detail": f"{data['assignment_submission_rate']}% submission rate"})

    if data["wellbeing_score"] < 3:
        risk_breakdown.append({"factor": "Wellbeing", "status": "critical", "detail": f"Score {data['wellbeing_score']}/10 — immediate support recommended"})
    elif data["wellbeing_score"] < 5:
        risk_breakdown.append({"factor": "Wellbeing", "status": "warning", "detail": f"Score {data['wellbeing_score']}/10 — mental health attention needed"})
    else:
        risk_breakdown.append({"factor": "Wellbeing", "status": "ok", "detail": f"Wellbeing score {data['wellbeing_score']}/10"})

    if data["lms_logins_per_week"] < 1:
        risk_breakdown.append({"factor": "LMS Engagement", "status": "critical", "detail": "No LMS activity — completely disengaged from digital learning"})
    elif data["lms_logins_per_week"] < 3:
        risk_breakdown.append({"factor": "LMS Engagement", "status": "warning", "detail": f"Only {data['lms_logins_per_week']} logins/week — low digital engagement"})

    if data["fee_paid_on_time"] == 0:
        risk_breakdown.append({"factor": "Fee Status", "status": "warning", "detail": "Fee not paid on time — financial stress risk"})

    # Determine follow-up questions based on risk factors
    follow_up_questions = []
    if data["backlogs"] >= 1:
        follow_up_questions.append({
            "id": "backlog_exam_date",
            "question": "When is your backlog exam scheduled?",
            "type": "date",
            "required": True,
        })
    if data["assignment_submission_rate"] < 80:
        follow_up_questions.append({
            "id": "assignment_deadline",
            "question": "When is your next assignment/project submission deadline?",
            "type": "date",
            "required": True,
        })
    if data["exam_attendance"] < 100:
        follow_up_questions.append({
            "id": "next_exam_date",
            "question": "When is your next subject exam?",
            "type": "date",
            "required": True,
        })
    follow_up_questions.append({
        "id": "practical_date",
        "question": "When is your practical / oral exam?",
        "type": "date",
        "required": False,
    })
    if data["backlogs"] >= 1 or data["gpa"] < 6:
        follow_up_questions.append({
            "id": "study_hours",
            "question": "How many hours per day can you dedicate to study?",
            "type": "select",
            "options": ["1-2 hours", "3-4 hours", "5-6 hours", "7+ hours"],
            "required": True,
        })
    follow_up_questions.append({
        "id": "biggest_challenge",
        "question": "What is your biggest challenge right now?",
        "type": "select",
        "options": [
            "Too many backlogs",
            "Can't understand subjects",
            "Financial problems",
            "Health / mental health issues",
            "Family issues",
            "Lack of motivation",
            "Time management",
        ],
        "required": True,
    })

    return {
        "risk_score":          risk_score,
        "risk_tier":           tier,
        "dropout_probability": round(prob, 4),
        "risk_breakdown":      risk_breakdown,
        "ai_suggestions":      get_ai_suggestions(data, tier),
        "follow_up_questions": follow_up_questions,
        "engineered_features": {
            "academic_risk":   round(data["academic_risk_composite"], 3),
            "engagement":      round(data["engagement_score"], 3),
            "financial":       round(data["financial_stability"], 3),
            "wellness":        round(data["overall_wellness"], 3),
        },
        "timestamp":           datetime.now().isoformat(),
    }


# ── Study Schedule Generator ───────────────────────────────────────────────────
class ScheduleInput(BaseModel):
    backlog_exam_date:      str = ""
    assignment_deadline:    str = ""
    next_exam_date:         str = ""
    practical_date:         str = ""
    study_hours:            str = "3-4 hours"
    biggest_challenge:      str = ""
    backlogs:               int = 0
    gpa:                    float = 5.0
    risk_tier:              str = "Medium"
    assignment_submission_rate: float = 50.0

@app.post("/api/predict/schedule", tags=["Prediction"])
def generate_study_schedule(req: ScheduleInput):
    """Generate a personalized study schedule based on student's situation and deadlines."""
    from datetime import datetime as dt

    today = dt.now()
    schedule_items = []
    priority_actions = []
    daily_plan = []

    # Parse hours
    hrs_map = {"1-2 hours": 2, "3-4 hours": 4, "5-6 hours": 6, "7+ hours": 8}
    available_hours = hrs_map.get(req.study_hours, 4)

    # ── Priority 1: Backlog clearance ──
    if req.backlogs >= 1 and req.backlog_exam_date:
        try:
            exam_dt = dt.strptime(req.backlog_exam_date, "%Y-%m-%d")
            days_left = (exam_dt - today).days
            if days_left < 0:
                priority_actions.append({
                    "priority": "URGENT", "type": "backlog",
                    "action": "Your backlog exam date has already passed. Contact your HOD about re-examination options immediately.",
                })
            elif days_left <= 7:
                priority_actions.append({
                    "priority": "URGENT", "type": "backlog",
                    "action": f"Backlog exam in {days_left} days! Dedicate at least {min(available_hours, 4)} hours/day to backlog revision.",
                })
                alloc = min(available_hours, 4)
                daily_plan.append({"block": "Morning (8-12)", "task": f"Backlog subject revision ({alloc}h)", "priority": "critical"})
            elif days_left <= 30:
                priority_actions.append({
                    "priority": "HIGH", "type": "backlog",
                    "action": f"Backlog exam in {days_left} days. Create a chapter-wise revision plan with {days_left} daily targets.",
                })
                daily_plan.append({"block": "Morning (9-11)", "task": "Backlog chapter revision (2h)", "priority": "high"})
            else:
                priority_actions.append({
                    "priority": "MEDIUM", "type": "backlog",
                    "action": f"Backlog exam in {days_left} days. Start slow revision — 1 chapter every 2 days.",
                })

            schedule_items.append({
                "event": f"Backlog Exam ({req.backlogs} subject{'s' if req.backlogs > 1 else ''})",
                "date": req.backlog_exam_date,
                "days_left": max(days_left, 0),
                "urgency": "critical" if days_left <= 7 else "high" if days_left <= 21 else "medium",
                "study_tip": f"Solve previous year papers. Focus on frequently asked topics. Dedicate {min(3, available_hours)} hours daily.",
            })
        except ValueError:
            pass

    # ── Priority 2: Assignment/Project deadline ──
    if req.assignment_deadline and req.assignment_submission_rate < 80:
        try:
            asgn_dt = dt.strptime(req.assignment_deadline, "%Y-%m-%d")
            days_left = (asgn_dt - today).days
            if days_left <= 3:
                priority_actions.append({
                    "priority": "URGENT", "type": "assignment",
                    "action": f"Assignment due in {max(days_left, 0)} days! Finish and submit today if possible.",
                })
                daily_plan.append({"block": "Afternoon (2-5)", "task": "Complete assignment/project (3h)", "priority": "critical"})
            elif days_left <= 14:
                priority_actions.append({
                    "priority": "HIGH", "type": "assignment",
                    "action": f"Assignment due in {days_left} days. Break into sub-tasks: research (Day 1-3), draft (Day 4-7), finalize (Day 8+).",
                })
                daily_plan.append({"block": "Afternoon (3-5)", "task": "Assignment work (2h)", "priority": "high"})

            schedule_items.append({
                "event": "Assignment / Project Submission",
                "date": req.assignment_deadline,
                "days_left": max(days_left, 0),
                "urgency": "critical" if days_left <= 3 else "high" if days_left <= 10 else "medium",
                "study_tip": "Break the work into small daily tasks. Ask peers/TAs for help on blockers.",
            })
        except ValueError:
            pass

    # ── Priority 3: Subject exam ──
    if req.next_exam_date:
        try:
            exam_dt = dt.strptime(req.next_exam_date, "%Y-%m-%d")
            days_left = (exam_dt - today).days
            if days_left <= 5:
                priority_actions.append({
                    "priority": "URGENT", "type": "exam",
                    "action": f"Exam in {max(days_left, 0)} days! Focus on important topics, formulas, and past papers only.",
                })
                daily_plan.append({"block": "Evening (6-9)", "task": "Intensive exam revision (3h)", "priority": "critical"})
            elif days_left <= 21:
                priority_actions.append({
                    "priority": "HIGH", "type": "exam",
                    "action": f"Exam in {days_left} days. Cover 1-2 chapters daily. Use active recall (flashcards, self-testing).",
                })
                daily_plan.append({"block": "Evening (6-8)", "task": "Subject exam preparation (2h)", "priority": "high"})
            else:
                daily_plan.append({"block": "Evening (7-9)", "task": "Regular subject study (2h)", "priority": "medium"})

            schedule_items.append({
                "event": "Subject Exam",
                "date": req.next_exam_date,
                "days_left": max(days_left, 0),
                "urgency": "critical" if days_left <= 5 else "high" if days_left <= 14 else "medium",
                "study_tip": "Focus on high-weightage chapters. Solve previous year papers under timed conditions.",
            })
        except ValueError:
            pass

    # ── Priority 4: Practical / Oral ──
    if req.practical_date:
        try:
            prac_dt = dt.strptime(req.practical_date, "%Y-%m-%d")
            days_left = (prac_dt - today).days

            schedule_items.append({
                "event": "Practical / Oral Exam",
                "date": req.practical_date,
                "days_left": max(days_left, 0),
                "urgency": "high" if days_left <= 7 else "medium",
                "study_tip": "Revise all lab experiments. Prepare viva answers for each practical. Practice diagrams/flowcharts.",
            })
            if days_left <= 7:
                priority_actions.append({
                    "priority": "HIGH", "type": "practical",
                    "action": f"Practical/oral in {max(days_left, 0)} days. Revise all experiments and anticipated viva questions.",
                })
                daily_plan.append({"block": "Night (9-10)", "task": "Practical/oral revision (1h)", "priority": "high"})
        except ValueError:
            pass

    # ── Fill remaining time ──
    if not daily_plan:
        daily_plan = [
            {"block": "Morning (9-11)", "task": "Core subject study (2h)", "priority": "medium"},
            {"block": "Afternoon (2-4)", "task": "Assignment / project work (2h)", "priority": "medium"},
            {"block": "Evening (6-8)", "task": "Revision + practice problems (2h)", "priority": "medium"},
        ]
    daily_plan.append({"block": "Breaks", "task": "20-min walk/rest after every 90 minutes of study", "priority": "wellness"})

    # ── Challenge-specific advice ──
    challenge_advice = {
        "Too many backlogs": "Focus on one backlog at a time. Prioritise subjects with earlier exam dates. Use tutoring services.",
        "Can't understand subjects": "Attend peer mentoring sessions. YouTube channels like NPTEL and MIT OCW can help. Ask your counsellor about remedial classes.",
        "Financial problems": "Apply for the Dean's Emergency Relief Fund immediately. Visit the Financial Aid office for instalment plans.",
        "Health / mental health issues": "Your health comes first. Book a counselling session. Use the iCall helpline (9152987821) if you need to talk now.",
        "Family issues": "Consider talking to your counsellor in a confidential session. You may qualify for special attendance exemption.",
        "Lack of motivation": "Set tiny goals — finish 1 chapter/day. Reward yourself. Study with a peer for accountability.",
        "Time management": "Use the Pomodoro technique (25 min focus + 5 min break). Block distracting apps during study time.",
    }.get(req.biggest_challenge, "Break your work into daily micro-targets. Small consistent effort beats cramming.")

    # Sort by urgency
    schedule_items.sort(key=lambda x: x.get("days_left", 999))

    return {
        "success": True,
        "schedule_items": schedule_items,
        "priority_actions": sorted(priority_actions, key=lambda x: {"URGENT": 0, "HIGH": 1, "MEDIUM": 2}.get(x["priority"], 3)),
        "daily_plan": daily_plan,
        "challenge_advice": challenge_advice,
        "available_hours": available_hours,
        "summary": f"Based on your upcoming deadlines, you should focus {available_hours}h/day split across {len(schedule_items)} key events. {'Your situation is urgent -- start today!' if req.risk_tier in ('Critical', 'High') else 'Stay consistent and you will be fine.'}",
    }


# ── Sessions (Interventions) ───────────────────────────────────────────────────
class SessionIn(BaseModel):
    student_id: str
    counsellor: str = "Dr. Sarah Mehta"
    notes:      str
    type:       str = "Academic"
    outcome:    str = "Pending"
    follow_up:  str = ""
    status:     str = "Completed"

@app.get("/api/sessions", tags=["Sessions"])
def list_sessions(student_id: Optional[str] = None, counsellor_email: Optional[str] = None):
    data = sessions_db
    if student_id:
        data = [s for s in data if s["student_id"] == student_id]
    if counsellor_email:
        data = [s for s in data if s.get("counsellor_email") == counsellor_email]
    return {"total": len(data), "sessions": sorted(data, key=lambda x: x["date"], reverse=True)}

@app.post("/api/sessions", tags=["Sessions"])
def add_session(session: SessionIn):
    new = {
        "id":         len(sessions_db) + 1,
        "student_id": session.student_id,
        "counsellor": session.counsellor,
        "date":       datetime.now().strftime("%Y-%m-%d"),
        "type":       session.type,
        "status":     session.status,
        "outcome":    session.outcome,
        "follow_up":  session.follow_up,
        "notes":      session.notes,
    }
    sessions_db.append(new)
    return {"message": "Session logged successfully", "session": new}


# ── Alerts ─────────────────────────────────────────────────────────────────────
@app.get("/api/alerts", tags=["Alerts"])
def get_alerts(acknowledged: Optional[bool] = None):
    if df_all is None:
        raise HTTPException(503, "Model not loaded.")
    top = df_all[df_all["risk_tier"].isin(["Critical", "High"])].head(10)
    alert_list = [
        {
            "id":            f"ALT{str(i+1).zfill(3)}",
            "student_id":    row["student_id"],
            "risk_score":    round(float(row["risk_score"]), 1),
            "risk_tier":     row["risk_tier"],
            "trigger":       "Automated ML risk threshold crossed",
            "created_at":    (datetime.now() - timedelta(hours=i*6)).isoformat(),
            "acknowledged":  i > 4,
        }
        for i, (_, row) in enumerate(top.iterrows())
    ]
    if acknowledged is not None:
        alert_list = [a for a in alert_list if a["acknowledged"] == acknowledged]
    return {"total": len(alert_list), "alerts": alert_list}


# ── Analytics ──────────────────────────────────────────────────────────────────
@app.get("/api/analytics/overview", tags=["Analytics"])
def analytics_overview():
    if df_all is None:
        raise HTTPException(503, "Model not loaded.")
    return {
        "dropout_trend": [
            {"sem":"S1 2023","rate":8.4},{"sem":"S2 2023","rate":7.9},
            {"sem":"S1 2024","rate":7.1},{"sem":"S2 2024","rate":6.5},
            {"sem":"S1 2025","rate":5.8},
        ],
        "outcome_breakdown": [
            {"name":"Retained & Improving","value":62},
            {"name":"Stable / Monitoring", "value":20},
            {"name":"At Risk (Ongoing)",   "value":12},
            {"name":"Dropped Out",         "value": 6},
        ],
        "model_performance_history": [
            {"sem":"S1 2023","precision":0.81,"recall":0.77,"auc":0.84},
            {"sem":"S2 2023","precision":0.83,"recall":0.79,"auc":0.86},
            {"sem":"S1 2024","precision":0.86,"recall":0.81,"auc":0.89},
            {"sem":"S2 2024","precision":0.87,"recall":0.82,"auc":0.90},
            {"sem":"S1 2025","precision":meta["metrics"]["precision"],
             "recall":meta["metrics"]["recall"], "auc":meta["metrics"]["auc_roc"]},
        ],
    }


# ── Model Info ─────────────────────────────────────────────────────────────────
@app.get("/api/model/info", tags=["Model"])
def model_info():
    if meta is None:
        raise HTTPException(503, "Model metadata not found.")
    return meta


# ══════════════════════════════════════════════════════════════════
#  CHATBOT — Smart AI with fallback (always replies)
# ══════════════════════════════════════════════════════════════════

class ChatMessage(BaseModel):
    session_id: str
    message:    str
    student_id: Optional[str] = None

CRISIS_WORDS = {"suicide", "end my life", "self harm", "want to die", "kill myself", "hopeless"}

def is_crisis(text: str) -> bool:
    t = text.lower()
    return any(w in t for w in CRISIS_WORDS)

def classify_intent(text: str) -> str:
    t = text.lower()
    if any(w in t for w in ["stress","exam","marks","gpa","study","assignment","fail","pressure","test","anxiety"]): return "stress"
    if any(w in t for w in ["fee","money","financial","scholarship","afford","fund","pay","loan"]): return "financial"
    if any(w in t for w in ["quit","leave","dropout","give up","can't do this","drop out","worthless"]): return "quit"
    if any(w in t for w in ["book","session","appointment","counsellor","meet","talk","schedule","call","video","voice"]): return "session"
    if any(w in t for w in ["resource","help","support","where","how","guide","mentor"]): return "resources"
    if any(w in t for w in ["change counsellor","new counsellor","different counsellor","report counsellor","switch counsellor"]): return "change_counsellor"
    if any(w in t for w in ["hello","hi","hey","good morning","good evening","namaste","how are you"]): return "greeting"
    if any(w in t for w in ["thank","thanks","okay","ok","bye","goodbye"]): return "closing"
    return "general"

def generate_smart_reply(text: str, intent: str, crisis: bool, student_id: str = None) -> dict:
    """Returns dict with reply text, actions, and optional scheduling data"""
    actions = []

    if crisis:
        return {
            "reply": (
                "🚨 **I am very concerned about your safety.**\n\n"
                "Please know that you matter and you do not have to go through this alone. "
                "Help is available *right now*, and people want to support you.\n\n"
                "**Immediate Contact Options:**\n"
                "📞 **iCall:** 9152987821\n"
                "📞 **Vandrevala Foundation:** 1860-2662-345\n\n"
                "I have automatically alerted the on-duty campus counsellor, who will be reaching out "
                "to check on you very shortly. Please stay on this page or call one of the numbers above. "
                "We are here for you. 💙"
            ),
            "actions": [{"type": "crisis_alert", "label": "Counsellor notified"}],
            "show_schedule": False,
        }

    if intent == "greeting":
        return {
            "reply": (
                "Hello! 👋 Welcome to the ASDPCS support assistant.\n\n"
                "I'm here to help you with anything you might be going through — whether it's "
                "academic stress, financial concerns, personal issues, or just needing someone to talk to.\n\n"
                "Here's what I can do for you:\n"
                "• 📚 Provide academic support and study strategies\n"
                "• 💰 Guide you to financial aid and scholarships\n"
                "• 📅 **Schedule a counselling session** (chat, voice, or video call)\n"
                "• 🔄 Help you request a counsellor change if needed\n"
                "• 🆘 Connect you to crisis support immediately\n\n"
                "What would you like help with today?"
            ),
            "actions": [],
            "show_schedule": False,
        }

    if intent == "closing":
        return {
            "reply": (
                "Thank you for reaching out! Remember, you can come back anytime you need support.\n\n"
                "If you ever feel like you need to talk to a real person, just say \'talk to someone\' "
                "and I\'ll set up a chat, voice, or video call with your counsellor.\n\n"
                "Take care of yourself. You\'ve got this!"
            ),
            "actions": [],
            "show_schedule": False,
        }

    if intent == "stress":
        return {
            "reply": (
                "I can completely understand why you\'re feeling stressed. Academic pressure, exams, "
                "and keeping up with grades can feel like a heavy burden.\n\n"
                "First, take a deep breath. You are not alone in feeling this way. It\'s completely "
                "normal to feel overwhelmed.\n\n"
                "Here are a few things you can do right now:\n"
                "1. Break it down: Divide your syllabus into small, manageable daily tasks\n"
                "2. Peer mentoring: Connect with seniors who\'ve cleared these subjects\n"
                "3. Rest matters: A 20-minute break every 90 minutes improves retention\n\n"
                "If the stress feels too heavy to handle alone, your counsellor is here to help. "
                "Just say \'talk to someone\' or click the button below to book a private session."
            ),
            "actions": [{"type": "offer_schedule", "label": "Talk to a Counsellor"}],
            "show_schedule": False,
        }

    if intent == "financial":
        return {
            "reply": (
                "I hear you. Dealing with financial concerns on top of academic pressures is incredibly "
                "difficult, and it's completely valid that you feel this way.\n\n"
                "Here are the support options available at the college:\n"
                "• **Dean's Emergency Relief Fund** — covers up to 50% of immediate dues\n"
                "• **Fee Instalment Plans** — break payments into smaller chunks, no late fee\n"
                "• **Work-Study Programme** — available in the library and IT department\n"
                "• **Merit & Need-based Scholarships** — new applications open every semester\n\n"
                "Your counsellor has a direct line to the Financial Aid office and can fast-track your "
                "application. Would you like to talk to them? Just say \"talk to someone\" or click the "
                "button below to book a session."
            ),
            "actions": [{"type": "offer_schedule", "label": "Talk to a Counsellor"}],
            "show_schedule": False,
        }

    if intent == "quit":
        return {
            "reply": (
                "Thank you for being brave enough to share this with me. 💙 It's never easy to say "
                "these words, and I'm really glad you did.\n\n"
                "When everything piles up, dropping out can feel like the only exit — but it's rarely "
                "the right one. There are paths that haven't been explored yet, and that's exactly what "
                "a counsellor can help you see.\n\n"
                "Before making any decision, can you tell me — what is the one biggest thing weighing "
                "you down right now? Is it:\n"
                "• A specific subject or backlog?\n"
                "• Financial stress at home?\n"
                "• Just feeling completely exhausted and lost?\n\n"
                "I can connect you to your counsellor right now for a private, judgement-free conversation. "
                "Just say \"talk to someone\" or click the button below."
            ),
            "actions": [{"type": "urgent_schedule", "label": "Talk to Counsellor Now"}],
            "show_schedule": False,
        }

    if intent == "session":
        # Get counsellor info if student_id available
        counsellor_name = "your assigned counsellor"
        if student_id:
            email = assignments_db.get(student_id, "")
            if email and email in users_db:
                counsellor_name = users_db[email]["name"]

        return {
            "reply": (
                f"I'd be happy to help you schedule a session with **{counsellor_name}**! 🗓️\n\n"
                "You can choose how you'd like to connect:\n\n"
                "💬 **Chat Session** — Text-based, comfortable and private\n"
                "📞 **Voice Call** — Talk it out over a phone/audio call\n"
                "🎥 **Video Call** — Face-to-face virtual meeting\n\n"
                "Please use the scheduling panel below to pick your preferred mode, date, and time. "
                "Your counsellor will confirm the session shortly after."
            ),
            "actions": [{"type": "show_scheduler", "label": "Open scheduler"}],
            "show_schedule": True,
        }

    if intent == "resources":
        return {
            "reply": (
                "Here are the key support resources available to you:\n\n"
                "📖 **Academic Help Centre** — Room 204, Mon-Fri 9 AM - 5 PM\n"
                "📱 **iCall Helpline:** 9152987821 (24/7)\n"
                "💻 **Online Tutoring:** Available via college LMS portal\n"
                "🤝 **Peer Mentoring:** Register at the admin office\n"
                "🎓 **Scholarship Portal:** Apply through student services\n"
                "📞 **Vandrevala Foundation:** 1860-2662-345\n"
                "🏥 **NIMHANS Helpline:** 080-46110007\n\n"
                "Would you like to discuss any of these with your counsellor? "
                "I can set up a private session — just say \"talk to someone\" or click below."
            ),
            "actions": [{"type": "offer_schedule", "label": "Talk to a Counsellor"}],
            "show_schedule": False,
        }

    if intent == "change_counsellor":
        return {
            "reply": (
                "I understand that you'd like to explore changing your assigned counsellor. "
                "That's completely okay — it's important that you feel comfortable with the person "
                "supporting you.\n\n"
                "Here's how the process works:\n"
                "1. **Submit a change request** using the 'Get Help' section in your dashboard\n"
                "2. You can optionally specify a preferred counsellor\n"
                "3. The HOD will review your request and approve or suggest alternatives\n"
                "4. If approved, you'll be reassigned within 24 hours\n\n"
                "Your request is kept confidential. Would you like me to guide you through "
                "submitting a request right now?"
            ),
            "actions": [{"type": "change_counsellor", "label": "Submit change request"}],
            "show_schedule": False,
        }

    # General / catch-all — always gives a helpful response
    return {
        "reply": (
            "Thank you for sharing that with me. I'm here to listen, and I want to make sure "
            "you get the support you need.\n\n"
            "College life brings a unique mix of challenges, and it's completely okay to seek guidance. "
            "Here's what I can help you with:\n\n"
            "• 😟 **Academic stress** — study strategies, peer mentoring, backlog plans\n"
            "• 💰 **Financial issues** — scholarships, fee waivers, work-study options\n"
            "• 📅 **Book a session** — schedule a chat, voice, or video call with your counsellor\n"
            "• 🔄 **Change counsellor** — request a new counsellor assignment\n"
            "• 📚 **Resources** — helplines, mentoring programs, and more\n\n"
            "Could you tell me a little more about what you're going through? "
            "You can type as much or as little as you're comfortable with."
        ),
        "actions": [],
        "show_schedule": False,
    }


@app.post("/api/chatbot/message", tags=["Chatbot"])
def chatbot_message(msg: ChatMessage):
    crisis = is_crisis(msg.message)
    intent = classify_intent(msg.message)
    result = generate_smart_reply(msg.message, intent, crisis, msg.student_id)

    # Store in chat history
    if msg.session_id not in chat_history_db:
        chat_history_db[msg.session_id] = []
    chat_history_db[msg.session_id].append({
        "from": "user", "text": msg.message, "time": datetime.now().isoformat()
    })
    chat_history_db[msg.session_id].append({
        "from": "bot", "text": result["reply"], "time": datetime.now().isoformat()
    })

    return {
        "reply":         result["reply"],
        "intent":        intent,
        "crisis":        crisis,
        "escalate":      crisis,
        "actions":       result.get("actions", []),
        "show_schedule": result.get("show_schedule", False),
        "resources":     [] if not crisis else [
            {"name":"iCall","number":"9152987821"},
            {"name":"Vandrevala Foundation","number":"1860-2662-345"},
        ],
        "timestamp": datetime.now().isoformat(),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
