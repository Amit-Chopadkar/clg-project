"""
Student Dropout Risk - Synthetic Data Generator
Generates 2000 realistic student records with academic, behavioural,
socioeconomic, and psychosocial features.
"""
import numpy as np
import pandas as pd
import sqlite3
import os

np.random.seed(42)
N = 2000

def generate_students(n=N):
    # --- Demographics ---
    gender = np.random.choice(['Male', 'Female', 'Other'], n, p=[0.52, 0.46, 0.02])
    age = np.random.randint(17, 26, n)
    branch = np.random.choice(
        ['Computer Science', 'Mechanical', 'Civil', 'Electronics', 'IT', 'Chemical'],
        n, p=[0.28, 0.22, 0.15, 0.18, 0.12, 0.05]
    )
    year_of_study = np.random.choice([1, 2, 3, 4], n, p=[0.28, 0.26, 0.25, 0.21])
    first_gen = np.random.choice([0, 1], n, p=[0.6, 0.4])   # 1 = first-gen college student

    # --- Academic ---
    gpa = np.round(np.clip(np.random.normal(6.8, 1.4, n), 4.0, 10.0), 2)
    backlogs = np.random.choice([0,1,2,3,4,5,6], n, p=[0.42,0.22,0.14,0.10,0.06,0.04,0.02])
    attendance_pct = np.round(np.clip(np.random.normal(74, 14, n), 20, 100), 1)
    assignments_submitted_pct = np.round(np.clip(np.random.normal(78, 16, n), 10, 100), 1)
    internal_marks_avg = np.round(np.clip(np.random.normal(62, 14, n), 20, 100), 1)

    # --- Behavioural ---
    library_visits_per_month = np.random.poisson(3, n)
    lms_logins_per_week = np.round(np.clip(np.random.normal(4.5, 2.5, n), 0, 15), 1)
    club_participation = np.random.choice([0, 1], n, p=[0.55, 0.45])
    disciplinary_incidents = np.random.choice([0,1,2,3], n, p=[0.75,0.16,0.06,0.03])

    # --- Socioeconomic ---
    family_income_band = np.random.choice(
        ['Below 1L', '1L-3L', '3L-6L', '6L-12L', 'Above 12L'],
        n, p=[0.18, 0.27, 0.28, 0.18, 0.09]
    )
    scholarship_holder = np.random.choice([0, 1], n, p=[0.65, 0.35])
    fee_dues = np.random.choice([0, 1], n, p=[0.72, 0.28])   # 1 = has pending fees
    part_time_job = np.random.choice([0, 1], n, p=[0.78, 0.22])
    commute_hours_per_day = np.round(np.clip(np.random.exponential(1.2, n), 0, 5), 1)

    # --- Psychosocial ---
    stress_score = np.random.randint(1, 11, n)          # 1=low, 10=high
    counselling_sessions = np.random.choice([0,1,2,3,4,5], n, p=[0.55,0.20,0.12,0.07,0.04,0.02])
    peer_support_score = np.random.randint(1, 6, n)     # 1=isolated, 5=strong network
    mental_health_flag = np.random.choice([0, 1], n, p=[0.82, 0.18])

    # --- Construct dropout probability from features (realistic logic) ---
    risk_score = (
        - 0.30 * (gpa - 4) / 6                         # high GPA reduces risk
        + 0.25 * backlogs / 6                           # backlogs increase risk
        - 0.15 * (attendance_pct - 20) / 80            # good attendance reduces risk
        + 0.12 * fee_dues                               # fee dues increase risk
        + 0.10 * (stress_score - 1) / 9                # stress increases risk
        - 0.08 * peer_support_score / 5                 # peer support reduces risk
        + 0.07 * first_gen                              # first-gen slightly higher risk
        + 0.06 * mental_health_flag                     # mental health flag increases risk
        - 0.05 * scholarship_holder                     # scholarship reduces risk
        + 0.04 * part_time_job                          # part-time job adds risk
        + 0.04 * disciplinary_incidents / 3             # incidents increase risk
        - 0.03 * (assignments_submitted_pct - 10) / 90  # assignments reduce risk
        + np.random.normal(0, 0.08, n)                  # noise
    )
    dropout_prob = 1 / (1 + np.exp(-5 * risk_score))
    dropout = (dropout_prob > 0.5).astype(int)

    # Risk tier
    def risk_tier(p):
        if p < 0.25: return 'Low'
        elif p < 0.50: return 'Medium'
        elif p < 0.75: return 'High'
        else: return 'Critical'

    risk_tier_col = [risk_tier(p) for p in dropout_prob]

    student_ids = [f"STU{str(i+1001).zfill(4)}" for i in range(n)]
    names = _generate_names(n)

    df = pd.DataFrame({
        'student_id': student_ids,
        'name': names,
        'age': age,
        'gender': gender,
        'branch': branch,
        'year_of_study': year_of_study,
        'first_gen_student': first_gen,
        'gpa': gpa,
        'backlogs': backlogs,
        'attendance_pct': attendance_pct,
        'assignments_submitted_pct': assignments_submitted_pct,
        'internal_marks_avg': internal_marks_avg,
        'library_visits_per_month': library_visits_per_month,
        'lms_logins_per_week': lms_logins_per_week,
        'club_participation': club_participation,
        'disciplinary_incidents': disciplinary_incidents,
        'family_income_band': family_income_band,
        'scholarship_holder': scholarship_holder,
        'fee_dues': fee_dues,
        'part_time_job': part_time_job,
        'commute_hours_per_day': commute_hours_per_day,
        'stress_score': stress_score,
        'counselling_sessions': counselling_sessions,
        'peer_support_score': peer_support_score,
        'mental_health_flag': mental_health_flag,
        'dropout_risk_prob': np.round(dropout_prob, 4),
        'risk_tier': risk_tier_col,
        'dropout': dropout,
    })
    return df


def _generate_names(n):
    first = ['Aarav','Vivaan','Aditya','Vihaan','Arjun','Sai','Reyansh','Ayaan',
             'Krishna','Ishaan','Diya','Priya','Ananya','Sneha','Kavya','Meera',
             'Pooja','Riya','Nisha','Divya','Rohan','Rahul','Amit','Vijay','Suresh',
             'Kiran','Neha','Anjali','Sunita','Rekha','Aryan','Dev','Yash','Raj',
             'Harsh','Simran','Tanvi','Shreya','Pallavi','Swati']
    last  = ['Sharma','Patel','Singh','Kumar','Joshi','Mehta','Verma','Gupta',
             'Mishra','Rao','Desai','Nair','Iyer','Reddy','Pillai','Malhotra',
             'Chopra','Ahuja','Bhat','Chaudhary']
    np.random.seed(42)
    return [f"{np.random.choice(first)} {np.random.choice(last)}" for _ in range(n)]


def save_to_csv(df, path):
    df.to_csv(path, index=False)
    print(f"[✓] CSV saved → {path} ({len(df)} rows)")


def save_to_sqlite(df, db_path):
    conn = sqlite3.connect(db_path)
    df.to_sql('students', conn, if_exists='replace', index=False)

    # Counselling sessions log table
    conn.execute("""
        CREATE TABLE IF NOT EXISTS counselling_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT,
            counsellor_name TEXT,
            session_date TEXT,
            notes TEXT,
            follow_up_required INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Predictions log
    conn.execute("""
        CREATE TABLE IF NOT EXISTS prediction_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT,
            predicted_prob REAL,
            risk_tier TEXT,
            model_version TEXT,
            predicted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    conn.close()
    print(f"[✓] SQLite DB saved → {db_path}")


if __name__ == '__main__':
    os.makedirs('../data', exist_ok=True)
    df = generate_students()
    save_to_csv(df, '../data/students.csv')
    save_to_sqlite(df, '../data/dropout.db')

    print("\n--- Dataset Summary ---")
    print(f"Total students : {len(df)}")
    print(f"Dropout rate   : {df['dropout'].mean()*100:.1f}%")
    print(f"Risk tiers     :\n{df['risk_tier'].value_counts().to_string()}")
    print(f"GPA range      : {df['gpa'].min()} – {df['gpa'].max()}")
