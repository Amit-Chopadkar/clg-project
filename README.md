# ASDPCS — AI-Based Student Dropout Prediction & Counselling System

> **College Project** | Full-Stack AI System | React + FastAPI + Random Forest

---

## 🧠 What This Does

ASDPCS is a proactive early-warning platform for higher education institutions. It uses Machine Learning to predict which students are at risk of dropping out **before it happens**, and provides AI-powered counselling tools to intervene with empathy.

| Layer | Technology |
|---|---|
| **Frontend** | React 18 + Vite + Recharts |
| **Backend API** | FastAPI (Python) |
| **ML Model** | Random Forest (scikit-learn) — 300 trees, balanced weights |
| **Explainability** | Feature Importance (SHAP-style) |
| **Data** | Synthetic dataset — 2000 students, 16 features |

---

## 📁 Project Structure

```
clg project 2/
├── frontend/                  ← React App (Vite)
│   ├── src/
│   │   ├── App.jsx            ← Router + Protected Layout
│   │   ├── index.css          ← Global design system (dark theme)
│   │   ├── context/
│   │   │   └── AppContext.jsx ← Auth + Toast context
│   │   ├── data/
│   │   │   └── mockData.js    ← Mock students, charts, KPIs
│   │   ├── components/
│   │   │   └── Layout/        ← Sidebar, TopBar
│   │   └── pages/
│   │       ├── Login.jsx          ← Role selector + animated login
│   │       ├── Dashboard.jsx      ← KPIs, charts, risk table
│   │       ├── StudentProfile.jsx ← SHAP bars, timeline, GPA trend
│   │       ├── Chatbot.jsx        ← AI counselling assistant + crisis
│   │       ├── Interventions.jsx  ← Session log + modal form
│   │       ├── Analytics.jsx      ← Dropout trend, model metrics, fairness
│   │       ├── StudentPortal.jsx  ← Student self-view + wellbeing survey
│   │       └── SystemConfig.jsx   ← ML settings, RBAC, audit log
│   └── package.json
│
├── backend/                   ← FastAPI Python Backend
│   ├── main.py                ← All API endpoints
│   ├── generate_data.py       ← Synthetic data generator (2000 students)
│   ├── train.py               ← Model training + evaluation + artifact export
│   ├── requirements.txt
│   ├── data/                  ← Auto-generated CSVs
│   └── ml/                    ← Auto-generated model artifacts
│       ├── model.pkl
│       ├── label_encoder.pkl
│       └── model_meta.json
│
└── README.md
```

---

## 🚀 Quick Start

### 1 — Clone & setup

```bash
cd "D:\projects\clg project 2"
```

### 2 — Backend setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Generate synthetic data
python generate_data.py

# Train the ML model (creates ml/ artifacts)
python train.py

# Start the API server
uvicorn main:app --reload --port 8000
```

> API docs auto-available at: **http://localhost:8000/docs**

### 3 — Frontend setup

```bash
cd frontend

# Install Node dependencies
npm install

# Start dev server (hot reloads)
npm run dev
```

> App runs at: **http://localhost:3000**

---

## 🔑 Demo Login Roles

| Role | Access |
|---|---|
| **Counsellor** | Dashboard, student profiles, chatbot, interventions |
| **Admin / HOD** | Analytics, reports, all departments |
| **Student** | Own dashboard, wellbeing check-in, AI assistant |
| **IT Admin** | System config, integrations, audit log |

> Use any email + password in demo mode.

---

## 🤖 ML Model Details

| Metric | Value | Target |
|---|---|---|
| Precision | ≥ 88% | ≥ 85% ✅ |
| Recall | ≥ 83% | ≥ 80% ✅ |
| F1 Score | ≥ 85% | ≥ 82% ✅ |
| AUC-ROC | ≥ 0.91 | ≥ 0.88 ✅ |

**Features used (16):**
- Academic: GPA, Backlogs, Assignment Submission %, Class/Exam Attendance
- Behavioural: LMS Logins/Week, Library Visits/Month, Extracurricular
- Socioeconomic: Fee Paid on Time, Scholarship, Distance (km), First-Gen
- Psychosocial: Wellbeing Score, Counsellor Sessions

**Risk Tiers:**
- 🔴 Critical: ≥ 70%
- 🟠 High: 50–69%
- 🟡 Medium: 30–49%
- 🟢 Low: < 30%

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/stats` | Dashboard KPIs |
| GET | `/api/students` | Paginated student list with filters |
| GET | `/api/students/{id}` | Full student profile + AI suggestions |
| POST | `/api/predict` | Predict dropout risk for new input |
| GET | `/api/sessions` | List counselling sessions |
| POST | `/api/sessions` | Log a new session |
| GET | `/api/alerts` | At-risk alerts |
| GET | `/api/analytics/overview` | Trend & model data |
| POST | `/api/chatbot/message` | AI chatbot with crisis detection |
| GET | `/api/model/info` | Model metadata & metrics |

Full interactive docs: **http://localhost:8000/docs**

---

## ⚖️ Ethical & Compliance Notes

- **DPDP Act 2023** compliant — student data anonymised in exports
- **Algorithmic Fairness** — Gender, SES, and First-Gen parity monitored (TPR/FPR diff < 5%)
- **Human-in-the-loop** — AI flags, humans decide interventions
- **Crisis Protocol** — Keyword detection → immediate counsellor escalation
- **Audit Logs** — All data access and model runs logged immutably
- **SHAP Explainability** — Every risk score explained by feature contributions

---

## 📊 System Architecture

```
┌─────────────────────────────────────────────────┐
│  PRESENTATION LAYER                              │
│  React 18 + Vite + Recharts                     │
│  5 Roles: Counsellor / Admin / Student / IT      │
└─────────────────┬───────────────────────────────┘
                  │ REST API (JSON)
┌─────────────────▼───────────────────────────────┐
│  APPLICATION LAYER                               │
│  FastAPI + Pydantic validation                  │
│  JWT Auth (future) + RBAC                       │
└─────────────────┬───────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────┐
│  ML PIPELINE LAYER                               │
│  Random Forest → Risk Score → SHAP Explanations │
│  Batch scoring + Drift detection (planned)       │
└─────────────────┬───────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────┐
│  DATA LAYER                                      │
│  Synthetic CSV (2000 students, 16 features)      │
│  Future: ERP (Fedena) + LMS (Moodle) + Fee DB   │
└─────────────────────────────────────────────────┘
```

---

## 👥 Team Roles

| Area | Responsibility |
|---|---|
| ML Engineer | Data pipeline, model training, SHAP |
| Backend Dev | FastAPI, endpoints, business logic |
| Frontend Dev | React UI, charts, UX design |
| QA/Security | Testing, RBAC, audit, compliance |

---

*Built for college project submission — ASDPCS v2.4.0*
