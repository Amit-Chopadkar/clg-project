"""
Student Dropout Risk — REST API Backend
Built with Python's built-in http.server (no external deps needed)
Endpoints:
  GET  /api/stats               — dashboard KPIs
  GET  /api/students            — paginated student list with filters
  GET  /api/students/<id>       — single student profile
  POST /api/predict             — predict dropout risk for new/existing student
  GET  /api/model/info          — model metadata & feature importances
  POST /api/counselling/log     — log a counselling session
  GET  /api/counselling/<id>    — get counselling history for student
  GET  /api/alerts              — students needing immediate attention
"""

import json
import sqlite3
import joblib
import numpy as np
import pandas as pd
import os
import sys
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
from datetime import datetime

# ── Paths ──────────────────────────────────────────────────────────────────────
BASE       = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR  = os.path.join(BASE, '../models')
DB_PATH    = os.path.join(BASE, '../data/dropout.db')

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

# ── Load model artifacts ───────────────────────────────────────────────────────
print("[→] Loading model artifacts...")
model        = joblib.load(os.path.join(MODEL_DIR, 'dropout_model.pkl'))
scaler       = joblib.load(os.path.join(MODEL_DIR, 'scaler.pkl'))
encoders     = joblib.load(os.path.join(MODEL_DIR, 'encoders.pkl'))
feature_cols = joblib.load(os.path.join(MODEL_DIR, 'feature_cols.pkl'))

with open(os.path.join(MODEL_DIR, 'model_report.json')) as f:
    model_report = json.load(f)

print("[✓] Model loaded:", model_report['model_name'])


# ── DB helper ─────────────────────────────────────────────────────────────────
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


# ── AI counselling suggestions ─────────────────────────────────────────────────
def generate_suggestions(student: dict, risk_prob: float) -> list:
    suggestions = []
    tier = _risk_tier(risk_prob)

    if student.get('backlogs', 0) >= 3:
        suggestions.append({
            'category': 'Academic',
            'priority': 'High',
            'action': f"Schedule academic remediation — {student['backlogs']} backlogs detected. "
                      f"Assign peer tutor and weekly check-ins."
        })
    if student.get('attendance_pct', 100) < 65:
        suggestions.append({
            'category': 'Academic',
            'priority': 'High',
            'action': f"Attendance critically low ({student['attendance_pct']}%). "
                      f"Contact student and HOD. Issue attendance warning letter."
        })
    if student.get('fee_dues', 0) == 1:
        suggestions.append({
            'category': 'Financial',
            'priority': 'High',
            'action': "Fee dues pending. Refer to financial aid office. "
                      "Check eligibility for emergency scholarship or installment plan."
        })
    if student.get('stress_score', 0) >= 7:
        suggestions.append({
            'category': 'Psychosocial',
            'priority': 'Medium',
            'action': f"High stress score ({student['stress_score']}/10). "
                      f"Refer to college counsellor for stress management sessions."
        })
    if student.get('mental_health_flag', 0) == 1:
        suggestions.append({
            'category': 'Psychosocial',
            'priority': 'High',
            'action': "Mental health flag raised. Immediate counsellor outreach required. "
                      "Ensure student knows about campus mental health resources."
        })
    if student.get('peer_support_score', 5) <= 2:
        suggestions.append({
            'category': 'Social',
            'priority': 'Medium',
            'action': "Low peer support score. Encourage club participation or "
                      "assign a student buddy/mentor from senior batch."
        })
    if student.get('first_gen_student', 0) == 1:
        suggestions.append({
            'category': 'Support',
            'priority': 'Medium',
            'action': "First-generation college student. Connect with First-Gen support "
                      "program. Provide career guidance and mentoring."
        })
    if student.get('gpa', 10) < 5.5:
        suggestions.append({
            'category': 'Academic',
            'priority': 'High',
            'action': f"GPA of {student.get('gpa')} is below acceptable threshold. "
                      f"Academic probation review recommended."
        })
    if student.get('lms_logins_per_week', 5) < 1.5:
        suggestions.append({
            'category': 'Engagement',
            'priority': 'Medium',
            'action': "Very low LMS engagement. Reach out to understand barriers "
                      "(connectivity, device issues, motivation)."
        })
    if tier == 'Critical':
        suggestions.insert(0, {
            'category': 'Urgent',
            'priority': 'Critical',
            'action': "⚠️ CRITICAL RISK: Student requires immediate intervention. "
                      "Schedule meeting with student, HOD, and parents/guardian within 48 hours."
        })
    if not suggestions:
        suggestions.append({
            'category': 'General',
            'priority': 'Low',
            'action': "Student is performing well. Continue regular check-ins and "
                      "encourage participation in extracurricular activities."
        })
    return suggestions


def _risk_tier(prob: float) -> str:
    if prob < 0.25: return 'Low'
    elif prob < 0.50: return 'Medium'
    elif prob < 0.75: return 'High'
    else: return 'Critical'


# ── Prediction helper ──────────────────────────────────────────────────────────
def predict_student(data: dict):
    row = {}
    for col in NUMERIC:
        row[col] = float(data.get(col, 0))
    for col in CATEGORICAL:
        val = str(data.get(col, ''))
        le = encoders[col]
        if val in le.classes_:
            row[col] = int(le.transform([val])[0])
        else:
            row[col] = 0

    X = pd.DataFrame([row])[feature_cols]
    X_scaled = scaler.transform(X)
    prob = float(model.predict_proba(X_scaled)[0][1])
    tier = _risk_tier(prob)
    return prob, tier


# ── Request Handler ────────────────────────────────────────────────────────────
class APIHandler(BaseHTTPRequestHandler):

    def log_message(self, format, *args):
        pass  # Silence default logs

    def _send_json(self, data, status=200):
        body = json.dumps(data, default=str).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', len(body))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(body)

    def _send_error(self, msg, status=400):
        self._send_json({'error': msg}, status)

    def _read_body(self):
        length = int(self.headers.get('Content-Length', 0))
        return json.loads(self.rfile.read(length)) if length else {}

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path   = parsed.path.rstrip('/')
        params = parse_qs(parsed.query)

        if path == '/api/stats':
            self._handle_stats()
        elif path == '/api/students':
            self._handle_students(params)
        elif path.startswith('/api/students/'):
            sid = path.split('/')[-1]
            self._handle_student_detail(sid)
        elif path == '/api/model/info':
            self._send_json(model_report)
        elif path == '/api/alerts':
            self._handle_alerts()
        elif path.startswith('/api/counselling/'):
            sid = path.split('/')[-1]
            self._handle_counselling_history(sid)
        elif path == '/health':
            self._send_json({'status': 'ok', 'timestamp': datetime.now().isoformat()})
        else:
            self._send_error('Not found', 404)

    def do_POST(self):
        parsed = urlparse(self.path)
        path   = parsed.path.rstrip('/')

        if path == '/api/predict':
            self._handle_predict()
        elif path == '/api/counselling/log':
            self._handle_log_session()
        else:
            self._send_error('Not found', 404)

    # ── Route handlers ──────────────────────────────────────────────────────────

    def _handle_stats(self):
        db = get_db()
        total = db.execute("SELECT COUNT(*) as c FROM students").fetchone()['c']
        by_tier = db.execute(
            "SELECT risk_tier, COUNT(*) as cnt FROM students GROUP BY risk_tier"
        ).fetchall()
        tier_counts = {r['risk_tier']: r['cnt'] for r in by_tier}
        dropout_rate = db.execute(
            "SELECT AVG(dropout) as r FROM students"
        ).fetchone()['r']
        avg_gpa = db.execute("SELECT AVG(gpa) as g FROM students").fetchone()['g']
        avg_attendance = db.execute("SELECT AVG(attendance_pct) as a FROM students").fetchone()['a']
        high_risk = tier_counts.get('High', 0) + tier_counts.get('Critical', 0)
        sessions_logged = db.execute("SELECT COUNT(*) as c FROM counselling_log").fetchone()['c']
        db.close()

        self._send_json({
            'total_students': total,
            'dropout_rate': round(float(dropout_rate) * 100, 1),
            'high_risk_count': high_risk,
            'critical_count': tier_counts.get('Critical', 0),
            'avg_gpa': round(float(avg_gpa), 2),
            'avg_attendance': round(float(avg_attendance), 1),
            'sessions_logged': sessions_logged,
            'risk_distribution': {
                'Low': tier_counts.get('Low', 0),
                'Medium': tier_counts.get('Medium', 0),
                'High': tier_counts.get('High', 0),
                'Critical': tier_counts.get('Critical', 0),
            }
        })

    def _handle_students(self, params):
        page     = int(params.get('page', ['1'])[0])
        per_page = int(params.get('per_page', ['20'])[0])
        tier     = params.get('tier', [''])[0]
        branch   = params.get('branch', [''])[0]
        search   = params.get('search', [''])[0]
        sort_by  = params.get('sort_by', ['dropout_risk_prob'])[0]
        order    = params.get('order', ['desc'])[0].upper()

        where  = []
        args   = []

        if tier:
            where.append("risk_tier = ?")
            args.append(tier)
        if branch:
            where.append("branch = ?")
            args.append(branch)
        if search:
            where.append("(name LIKE ? OR student_id LIKE ?)")
            args += [f'%{search}%', f'%{search}%']

        where_clause = ("WHERE " + " AND ".join(where)) if where else ""
        safe_sort = sort_by if sort_by in ['dropout_risk_prob', 'gpa', 'attendance_pct', 'name', 'backlogs'] else 'dropout_risk_prob'
        safe_order = 'DESC' if order == 'DESC' else 'ASC'

        db = get_db()
        total = db.execute(
            f"SELECT COUNT(*) as c FROM students {where_clause}", args
        ).fetchone()['c']

        offset = (page - 1) * per_page
        rows = db.execute(
            f"""SELECT student_id, name, branch, year_of_study, gpa, backlogs,
                       attendance_pct, risk_tier, dropout_risk_prob, fee_dues,
                       stress_score, mental_health_flag
                FROM students {where_clause}
                ORDER BY {safe_sort} {safe_order}
                LIMIT ? OFFSET ?""",
            args + [per_page, offset]
        ).fetchall()
        db.close()

        self._send_json({
            'students': [dict(r) for r in rows],
            'total': total,
            'page': page,
            'per_page': per_page,
            'pages': (total + per_page - 1) // per_page,
        })

    def _handle_student_detail(self, student_id):
        db = get_db()
        row = db.execute(
            "SELECT * FROM students WHERE student_id = ?", [student_id]
        ).fetchone()
        if not row:
            db.close()
            return self._send_error('Student not found', 404)

        student = dict(row)
        risk_prob = student['dropout_risk_prob']
        suggestions = generate_suggestions(student, risk_prob)

        sessions = db.execute(
            "SELECT * FROM counselling_log WHERE student_id = ? ORDER BY created_at DESC LIMIT 5",
            [student_id]
        ).fetchall()
        db.close()

        self._send_json({
            **student,
            'suggestions': suggestions,
            'recent_sessions': [dict(s) for s in sessions],
        })

    def _handle_predict(self):
        data = self._read_body()
        if not data:
            return self._send_error('No data provided')

        prob, tier = predict_student(data)
        suggestions = generate_suggestions(data, prob)

        # Log prediction if student_id provided
        sid = data.get('student_id')
        if sid:
            db = get_db()
            db.execute(
                "INSERT INTO prediction_log (student_id, predicted_prob, risk_tier, model_version) VALUES (?,?,?,?)",
                [sid, prob, tier, model_report['model_version']]
            )
            db.commit()
            db.close()

        self._send_json({
            'student_id': sid,
            'dropout_risk_prob': round(prob, 4),
            'risk_tier': tier,
            'suggestions': suggestions,
        })

    def _handle_alerts(self):
        db = get_db()
        rows = db.execute("""
            SELECT student_id, name, branch, year_of_study,
                   gpa, backlogs, attendance_pct, dropout_risk_prob, risk_tier,
                   fee_dues, mental_health_flag, stress_score
            FROM students
            WHERE risk_tier IN ('High','Critical')
            ORDER BY dropout_risk_prob DESC
            LIMIT 50
        """).fetchall()
        db.close()
        self._send_json({'alerts': [dict(r) for r in rows], 'count': len(rows)})

    def _handle_counselling_history(self, student_id):
        db = get_db()
        rows = db.execute(
            "SELECT * FROM counselling_log WHERE student_id = ? ORDER BY created_at DESC",
            [student_id]
        ).fetchall()
        db.close()
        self._send_json({'sessions': [dict(r) for r in rows]})

    def _handle_log_session(self):
        data = self._read_body()
        required = ['student_id', 'counsellor_name', 'notes']
        for field in required:
            if not data.get(field):
                return self._send_error(f'Missing field: {field}')

        db = get_db()
        db.execute(
            """INSERT INTO counselling_log
               (student_id, counsellor_name, session_date, notes, follow_up_required)
               VALUES (?,?,?,?,?)""",
            [
                data['student_id'],
                data['counsellor_name'],
                data.get('session_date', datetime.now().strftime('%Y-%m-%d')),
                data['notes'],
                int(data.get('follow_up_required', 0))
            ]
        )
        db.commit()
        db.close()
        self._send_json({'success': True, 'message': 'Session logged successfully'})


# ── Entry point ────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    server = HTTPServer(('0.0.0.0', port), APIHandler)
    print(f"\n{'='*55}")
    print(f"  🎓 Dropout Risk API running on http://localhost:{port}")
    print(f"{'='*55}")
    print("  Endpoints:")
    print("    GET  /api/stats")
    print("    GET  /api/students?page=1&tier=High&branch=CSE")
    print("    GET  /api/students/<id>")
    print("    POST /api/predict")
    print("    GET  /api/alerts")
    print("    POST /api/counselling/log")
    print(f"{'='*55}\n")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[→] Server stopped.")
