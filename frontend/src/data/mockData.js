// ═══════════════════════════════════════════════════════════════
//  ASDPCS — Mock Data (simulates ML API responses)
// ═══════════════════════════════════════════════════════════════

const AVATARS = ['#6c63ff','#a855f7','#00d4aa','#f06292','#ffb300','#26c6da','#ef5350','#66bb6a','#ab47bc','#8d6e63']

const depts   = ['CSE','ECE','MECH','CIVIL','MBA']
const semList = [1,2,3,4,5,6,7,8]

function pick(arr) { return arr[Math.floor(Math.random()*arr.length)] }
function flt(min,max,dp=1) { return +(Math.random()*(max-min)+min).toFixed(dp) }
function int(min,max) { return Math.floor(Math.random()*(max-min+1))+min }

const firstNames = ['Priya','Rahul','Anjali','Arjun','Sneha','Vikram','Meera','Karthik','Divya','Rohit',
  'Lakshmi','Aditya','Kavya','Nikhil','Pooja','Sai','Harini','Tushar','Nandini','Varun',
  'Ishita','Ravi','Bhavana','Akash','Supriya','Deepak','Kriti','Abhijit','Shruti','Gaurav']
const lastNames  = ['Sharma','Kumar','Patel','Singh','Nair','Reddy','Mehta','Rao','Joshi','Iyer',
  'Pillai','Menon','Das','Bose','Agarwal','Gupta','Kapoor','Shah','Verma','Mishra']

export const RISK_COLORS = {
  CRITICAL: '#e53e3e',
  HIGH:     '#dd6b20',
  MEDIUM:   '#d69e2e',
  LOW:      '#38a169',
}

function riskLevel(score) {
  if (score >= 0.85) return 'CRITICAL'
  if (score >= 0.65) return 'HIGH'
  if (score >= 0.40) return 'MEDIUM'
  return 'LOW'
}

const SHAP_FEATURES = [
  'Attendance Trend',
  'Days Since LMS Login',
  'GPA Delta (vs Last Sem)',
  'Assignment Submission Rate',
  'Fee Overdue Days',
  'Weekly Logins Count',
  'Library Visits (30d)',
  'Wellbeing Score',
  'Backlog Count',
  'Peer Interaction Score',
]

function generateSHAP(riskScore) {
  // Higher risk → more positive shap from bad features
  return SHAP_FEATURES.map((f,i) => {
    const magnitude = flt(0.02, 0.35)
    const isRiskDriver = (i < 5 && riskScore > 0.6) ? Math.random() > 0.3 : Math.random() > 0.6
    return { feature: f, shap: isRiskDriver ? magnitude : -magnitude*0.7, value: flt(0,100) }
  }).sort((a,b) => Math.abs(b.shap) - Math.abs(a.shap))
}

function generateStudent(id) {
  const first = firstNames[int(0,29)]
  const last  = lastNames[int(0,19)]
  const risk  = flt(0.08, 0.97)
  const dept  = pick(depts)
  const sem   = pick(semList)
  const gpa   = flt(4.5, 9.8)
  const prevGpa = flt(4.0, 9.5)
  const att   = flt(42, 98)
  const lmsLogin = int(0, 30)
  const feeDue = int(0, 60)

  const trends = ['▲ Worsening','▼ Improving','→ Stable']
  const trendDir = risk > 0.65 ? 0 : risk < 0.35 ? 1 : 2
  const interventionCounts = int(0, 5)

  const lastContact = ['2 days ago','1 week ago','3 weeks ago','1 month ago','Never'][int(0,4)]
  const topFactor   = SHAP_FEATURES[int(0,4)]

  const colors = AVATARS[int(0,9)]
  const initials = `${first[0]}${last[0]}`

  return {
    id: `STU${String(id).padStart(4,'0')}`,
    name: `${first} ${last}`,
    initials,
    avatarColor: colors,
    dept,
    sem,
    year: Math.ceil(sem/2),
    email: `${first.toLowerCase()}.${last.toLowerCase()}@college.edu`,
    phone: `+91 ${int(7000000000,9999999999)}`,
    admissionYear: 2023 - Math.ceil(sem/2) + 1,
    gender: pick(['Male','Female','Other']),
    firstGen: Math.random() > 0.6,
    scholarship: Math.random() > 0.55,

    riskScore: risk,
    riskLevel: riskLevel(risk),
    trend: trends[trendDir],
    trendDelta: flt(-0.18, 0.18),

    gpa,
    prevGpa,
    gpaDelta: +(gpa - prevGpa).toFixed(2),
    attendance: att,
    lmsLoginDaysSince: lmsLogin,
    lmsLoginsMonth: int(0, 28),
    assignmentRate: flt(20, 100),
    feeDueDays: feeDue,
    feeStatus: feeDue > 30 ? 'Overdue' : feeDue > 0 ? 'Pending' : 'Paid',
    backlogs: int(0, 4),
    libraryVisits: int(0, 14),
    wellbeingScore: flt(1, 10),

    topFactor,
    lastContact,
    interventionCount: interventionCounts,
    shap: generateSHAP(risk),

    academicTimeline: [
      { type:'info',  event:'Enrolled in Semester '+sem, date:'Aug 2025' },
      { type: risk>0.7?'alert':'info', event: risk>0.7 ? 'Attendance dropped to '+att.toFixed(0)+'%' : 'Attendance normal: '+att.toFixed(0)+'%', date:'Sep 2025' },
      { type: lmsLogin>14?'warn':'ok', event: lmsLogin>14 ? `No LMS login for ${lmsLogin} days` : 'Regular LMS engagement', date:'Oct 2025' },
      { type: feeDue>30?'alert':'ok', event: feeDue>30 ? `Fee overdue by ${feeDue} days` : 'Fee payment up to date', date:'Nov 2025' },
      { type: risk>0.65?'alert':'ok', event: risk>0.65 ? '⚠ High dropout risk detected by AI' : '✓ Risk score within acceptable range', date:'Nov 2025' },
    ],
  }
}

// Generate 30 students
let students = Array.from({length:30}, (_,i) => generateStudent(i+1))

// Sort by risk desc
students.sort((a,b) => b.riskScore - a.riskScore)

export { students }

// ─── INTERVENTIONS ───────────────────────────────────────────
export const INTERVENTIONS = [
  { id:'INT001', studentId:'STU0001', studentName:students[0]?.name||'Priya Sharma', date:'2025-11-12', type:'Academic', notes:'Discussed declining attendance and LMS inactivity. Student mentioned workload stress. Provided study plan.', outcome:'Improving', followUp:'2025-11-26', counsellor:'Dr. Sarah Mehta' },
  { id:'INT002', studentId:'STU0002', studentName:students[1]?.name||'Rahul Kumar',  date:'2025-11-10', type:'Financial', notes:'Fee overdue. Helped student apply for emergency scholarship and installment plan.', outcome:'Stable',    followUp:'2025-12-01', counsellor:'Dr. Sarah Mehta' },
  { id:'INT003', studentId:'STU0004', studentName:students[3]?.name||'Arjun Singh',  date:'2025-11-08', type:'Personal', notes:'Student expressed family pressure affecting studies. Referred to family counselling.', outcome:'Critical',  followUp:'2025-11-18', counsellor:'Mr. Suresh Iyer' },
  { id:'INT004', studentId:'STU0003', studentName:students[2]?.name||'Anjali Patel', date:'2025-11-05', type:'Academic', notes:'Backlog in 2 subjects. Designed catch-up schedule and peer-tutor assignment.', outcome:'Improving', followUp:'2025-11-22', counsellor:'Dr. Sarah Mehta' },
  { id:'INT005', studentId:'STU0007', studentName:students[6]?.name||'Meera Nair',   date:'2025-11-01', type:'Mental Health', notes:'Low wellbeing score reported via survey. Active listening session. Referred to clinical counsellor.', outcome:'Pending', followUp:'2025-11-15', counsellor:'Dr. Priya Das' },
]

// ─── ALERTS ──────────────────────────────────────────────────
export const ALERTS = students.slice(0,6).map((s,i) => ({
  id: `ALT${String(i+1).padStart(3,'0')}`,
  studentId: s.id,
  studentName: s.name,
  dept: s.dept,
  riskScore: s.riskScore,
  riskLevel: s.riskLevel,
  trigger: ['Attendance < 60%','LMS inactive > 14d','Fee overdue > 30d','GPA dropped > 1.5','Wellbeing score < 4'][i%5],
  createdAt: new Date(Date.now() - i*86400000).toLocaleDateString(),
  acknowledged: i > 2,
}))

// ─── ANALYTICS ───────────────────────────────────────────────
export const DROPOUT_TREND = [
  { sem: 'S1 2023', rate: 8.4, predicted: null },
  { sem: 'S2 2023', rate: 7.9, predicted: null },
  { sem: 'S1 2024', rate: 7.1, predicted: null },
  { sem: 'S2 2024', rate: 6.5, predicted: null },
  { sem: 'S1 2025', rate: 5.8, predicted: 5.9 },
  { sem: 'S2 2025', rate: null, predicted: 4.8 },
]

export const DEPT_RISK = [
  { dept:'CSE',  critical:2, high:5, medium:8, low:14 },
  { dept:'ECE',  critical:3, high:4, medium:6, low:11 },
  { dept:'MECH', critical:4, high:6, medium:9, low: 8 },
  { dept:'CIVIL',critical:1, high:3, medium:5, low:12 },
  { dept:'MBA',  critical:2, high:2, medium:4, low:10 },
]

export const OUTCOME_DATA = [
  { name:'Retained & Improving', value:62, fill:'#38a169' },
  { name:'Stable / Monitoring',  value:20, fill:'#6c63ff' },
  { name:'At Risk (Ongoing)',     value:12, fill:'#d69e2e' },
  { name:'Dropped Out',          value: 6, fill:'#e53e3e' },
]

export const WEEKLY_ALERTS = [
  { week:'Wk1', alerts:12 },
  { week:'Wk2', alerts:18 },
  { week:'Wk3', alerts:14 },
  { week:'Wk4', alerts:22 },
  { week:'Wk5', alerts:16 },
  { week:'Wk6', alerts:28 },
  { week:'Wk7', alerts:20 },
  { week:'Wk8', alerts:24 },
]

export const MODEL_PERFORMANCE = [
  { sem:'S1 2023', precision:0.81, recall:0.77, auc:0.84 },
  { sem:'S2 2023', precision:0.83, recall:0.79, auc:0.86 },
  { sem:'S1 2024', precision:0.86, recall:0.81, auc:0.89 },
  { sem:'S2 2024', precision:0.87, recall:0.82, auc:0.90 },
  { sem:'S1 2025', precision:0.89, recall:0.84, auc:0.92 },
]

export const RISK_FACTOR_FREQ = [
  { factor:'Low Attendance',    count:41 },
  { factor:'LMS Inactivity',    count:37 },
  { factor:'GPA Drop',          count:29 },
  { factor:'Fee Overdue',       count:24 },
  { factor:'Low Wellbeing',     count:19 },
  { factor:'Assignment Gaps',   count:16 },
  { factor:'High Backlogs',     count:13 },
]

// ─── SYSTEM CONFIG ────────────────────────────────────────────
export const INTEGRATIONS = [
  { name:'College ERP (Fedena)', status:'online',  lastSync:'5 min ago',  desc:'Attendance & Marks' },
  { name:'LMS (Moodle)',         status:'online',  lastSync:'12 min ago', desc:'Login & Assignments' },
  { name:'Fee Management',       status:'online',  lastSync:'1 hr ago',   desc:'Payment Records'     },
  { name:'Library System',       status:'offline', lastSync:'2 days ago', desc:'Visit Records'       },
  { name:'Student Self-Report',  status:'online',  lastSync:'Live',       desc:'Wellbeing Surveys'   },
]

export const AUDIT_LOGS = [
  { action:'Risk batch run completed — 30 students scored',          user:'System',       time:'2025-11-15 02:00' },
  { action:'Counsellor Sarah M. viewed profile of STU0001',         user:'Sarah Mehta',  time:'2025-11-15 09:14' },
  { action:'Intervention INT001 logged',                             user:'Sarah Mehta',  time:'2025-11-15 09:32' },
  { action:'Alert ALT001 acknowledged',                              user:'Sarah Mehta',  time:'2025-11-15 09:35' },
  { action:'Admin Rajesh exported department report (PDF)',          user:'Dr. Rajesh',   time:'2025-11-14 16:52' },
  { action:'Model retrained — v2.4.0 promoted to production',        user:'System',       time:'2025-11-13 03:00' },
  { action:'New student STU0031 onboarded to system',                user:'IT Admin',     time:'2025-11-13 10:00' },
]

// ─── KPIs ─────────────────────────────────────────────────────
export const DASHBOARD_KPIS = [
  { label:'Critical Risk',    value: students.filter(s=>s.riskLevel==='CRITICAL').length, icon:'🔴', color:'#e53e3e', change:'+2 this week',  up:true  },
  { label:'High Risk',        value: students.filter(s=>s.riskLevel==='HIGH').length,     icon:'🟠', color:'#dd6b20', change:'+1 this week',  up:true  },
  { label:'Medium Risk',      value: students.filter(s=>s.riskLevel==='MEDIUM').length,   icon:'🟡', color:'#d69e2e', change:'No change',      up:false },
  { label:'Total Monitored',  value: students.length,                                      icon:'👥', color:'#6c63ff', change:'All departments', up:false },
  { label:'Interventions',    value: INTERVENTIONS.length,                                 icon:'📋', color:'#38a169', change:'This semester',   up:false },
  { label:'Model Precision',  value:'89%',                                                 icon:'🎯', color:'#00d4aa', change:'v2.4.0',          up:false },
]

export const ANALYTICS_KPIS = [
  { label:'Semester Dropout Rate', value:'5.8%',  icon:'📉', color:'#38a169', change:'↓ 0.7% vs last sem', up:false },
  { label:'Retention Lift',        value:'17%',   icon:'📈', color:'#6c63ff', change:'YoY improvement',    up:false },
  { label:'Interventions Done',    value:42,      icon:'💬', color:'#00d4aa', change:'Avg 2.1/student',     up:false },
  { label:'Chatbot Sessions',      value:218,     icon:'🤖', color:'#a855f7', change:'Avg 4.2★ rating',     up:false },
]
