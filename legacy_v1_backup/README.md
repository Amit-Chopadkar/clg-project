# EduGuard — Student Dropout Risk Intelligence Platform

A complete ML-powered system for predicting and preventing student dropout.

---

## 📁 Project Structure

```
dropout_project/
├── ml/
│   ├── generate_data.py     # Generates 2000 synthetic student records
│   └── train.py             # Trains & evaluates 3 ML models
├── backend/
│   └── api.py               # REST API (7 endpoints, no external deps)
├── data/
│   ├── students.csv         # Full dataset (2000 rows, 28 features)
│   └── dropout.db           # SQLite DB (students + counselling_log tables)
├── models/
│   ├── dropout_model.pkl    # Trained model (Logistic Regression)
│   ├── scaler.pkl           # Feature scaler
│   ├── encoders.pkl         # Label encoders for categorical features
│   ├── feature_cols.pkl     # Feature column order
│   └── model_report.json   # Evaluation metrics & feature importances
└── dropout_dashboard.html   # ← OPEN THIS IN CHROME (no server needed)
```

---

## 🚀 Quick Start

### Option A — Dashboard Only (Recommended)
Just open `dropout_dashboard.html` in Chrome. Everything is embedded — no server needed.

### Option B — With Live API
```bash
# 1. Generate data & train model (one time)
cd ml
python3 generate_data.py
python3 train.py

# 2. Start the API server
cd ../backend
python3 api.py 8000

# 3. Open dashboard
open ../dropout_dashboard.html
```

---

## 🤖 ML Pipeline

| Model | AUC-ROC | Precision | Recall | F1 |
|---|---|---|---|---|
| Logistic Regression ★ | **0.9388** | 0.5536 | 0.8611 | 0.6739 |
| Random Forest | 0.9183 | 0.7143 | 0.5556 | 0.6250 |
| Gradient Boosting | 0.9174 | 0.7500 | 0.5000 | 0.6000 |

- **5-Fold CV AUC: 0.9323 ± 0.0107**
- Temporal train/test split (no data leakage)
- Class-balanced training (19.2% dropout rate)

### Top Features
1. Backlogs
2. GPA
3. Fee dues
4. Attendance %
5. Stress score

---

## 📊 Dashboard Features

| Page | Features |
|---|---|
| Dashboard | KPI cards, risk donut chart, branch/year risk bars, feature importances |
| Risk Monitor | Searchable/filterable table of 500 students, sortable columns |
| Alerts | High & Critical students needing immediate attention |
| Predict | Real-time risk calculator with AI intervention suggestions |
| Model Info | Model comparison, confusion matrix, training config |

### Student Detail Panel
Click any student row to open a slide-in panel with:
- Risk meter with visual gauge
- 12 academic + psychosocial stats
- AI-generated intervention suggestions
- Counselling session logger (in-session memory)

---

## 🔌 API Endpoints

```
GET  /api/stats                    → Dashboard KPIs
GET  /api/students?page=1&tier=High  → Filtered student list
GET  /api/students/<id>            → Student profile + AI suggestions
POST /api/predict                  → Predict risk for any student
GET  /api/alerts                   → High+Critical students
POST /api/counselling/log          → Log a counselling session
GET  /api/counselling/<id>         → Counselling history
GET  /health                       → API health check
```

---

## 🔧 Tech Stack

- **ML**: scikit-learn (Logistic Regression, Random Forest, Gradient Boosting)
- **Data**: pandas, numpy, SQLite
- **API**: Python http.server (zero external dependencies)
- **Frontend**: Vanilla HTML/CSS/JS (Syne + DM Mono fonts, embedded data)
- **Features**: 20 numeric + 3 categorical features across 5 groups

---

## 📋 Dataset Features

| Group | Features |
|---|---|
| Academic | GPA, backlogs, attendance%, assignments%, internal marks, LMS logins |
| Behavioural | Library visits, club participation, disciplinary incidents |
| Socioeconomic | Income band, scholarship, fee dues, part-time job, commute |
| Psychosocial | Stress score, counselling sessions, peer support, MH flag |
| Demographic | Age, gender, branch, year, first-gen status |
