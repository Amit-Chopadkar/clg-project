import numpy as np
import pandas as pd
import os

np.random.seed(42)
N = 2000

def generate_students(n):
    student_id = [f"STU{str(i).zfill(4)}" for i in range(1, n + 1)]
    gender     = np.random.choice(["Male", "Female"], n, p=[0.55, 0.45])
    age        = np.random.randint(17, 24, n)
    first_gen  = np.random.choice([0, 1], n, p=[0.6, 0.4])

    # Academic
    gpa                      = np.clip(np.random.normal(6.5, 1.5, n), 2.0, 10.0)
    backlogs                 = np.random.choice([0, 1, 2, 3, 4, 5], n, p=[0.45, 0.25, 0.15, 0.08, 0.04, 0.03])
    assignment_submission    = np.clip(np.random.normal(78, 18, n), 0, 100)
    exam_attendance          = np.clip(np.random.normal(82, 15, n), 0, 100)

    # Behavioural
    class_attendance         = np.clip(np.random.normal(76, 17, n), 0, 100)
    lms_logins_per_week      = np.clip(np.random.normal(5, 3, n), 0, 20)
    library_visits           = np.clip(np.random.normal(3, 2.5, n), 0, 15)
    extracurricular          = np.random.choice([0, 1], n, p=[0.45, 0.55])

    # Socioeconomic
    fee_paid_on_time         = np.random.choice([0, 1], n, p=[0.25, 0.75])
    scholarship              = np.random.choice([0, 1], n, p=[0.65, 0.35])
    distance_km              = np.clip(np.random.exponential(15, n), 1, 80)

    # Psychosocial
    wellbeing_score          = np.clip(np.random.normal(6.5, 2, n), 1, 10)
    counsellor_sessions      = np.random.choice([0, 1, 2, 3, 4], n, p=[0.55, 0.20, 0.13, 0.07, 0.05])

    # Dropout probability (domain-informed formula)
    dropout_prob = (
        0.25 * (10 - gpa) / 8 +
        0.20 * (backlogs / 5) +
        0.15 * (1 - class_attendance / 100) +
        0.10 * (1 - assignment_submission / 100) +
        0.10 * (1 - fee_paid_on_time) +
        0.08 * first_gen +
        0.07 * (1 - wellbeing_score / 10) +
        0.05 * (distance_km / 80)
    )
    dropout_prob = np.clip(dropout_prob + np.random.normal(0, 0.05, n), 0, 1)
    dropped_out  = (dropout_prob > 0.42).astype(int)

    depts = np.random.choice(["CSE", "ECE", "MECH", "CIVIL", "MBA"], n,
                              p=[0.30, 0.22, 0.20, 0.16, 0.12])
    sems  = np.random.choice([1, 2, 3, 4, 5, 6, 7, 8], n)

    df = pd.DataFrame({
        "student_id":               student_id,
        "gender":                   gender,
        "age":                      age,
        "first_gen_student":        first_gen,
        "department":               depts,
        "semester":                 sems,
        "gpa":                      gpa.round(2),
        "backlogs":                 backlogs,
        "assignment_submission_rate": assignment_submission.round(1),
        "exam_attendance":          exam_attendance.round(1),
        "class_attendance":         class_attendance.round(1),
        "lms_logins_per_week":      lms_logins_per_week.round(1),
        "library_visits_per_month": library_visits.round(1),
        "extracurricular":          extracurricular,
        "fee_paid_on_time":         fee_paid_on_time,
        "scholarship":              scholarship,
        "distance_km":              distance_km.round(1),
        "wellbeing_score":          wellbeing_score.round(1),
        "counsellor_sessions":      counsellor_sessions,
        "dropped_out":              dropped_out,
    })
    return df


if __name__ == "__main__":
    os.makedirs("data", exist_ok=True)
    df = generate_students(N)
    df.to_csv("data/students.csv", index=False)
    print(f"[OK] Generated {N} students | Dropout rate: {df['dropped_out'].mean()*100:.1f}%")
    print(df.head(3))
