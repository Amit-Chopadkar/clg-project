import { useParams, useNavigate } from 'react-router-dom'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { students, RISK_COLORS } from '../data/mockData'
import { useToast } from '../context/AppContext'

const TREND_DATA = (gpa, att) => [
  { sem:'S1 2023', gpa: +(gpa + 1.2).toFixed(1), att: +(att + 15).toFixed(0) },
  { sem:'S2 2023', gpa: +(gpa + 0.7).toFixed(1), att: +(att + 10).toFixed(0) },
  { sem:'S1 2024', gpa: +(gpa + 0.3).toFixed(1), att: +(att + 5).toFixed(0)  },
  { sem:'S2 2024', gpa: +(gpa + 0.1).toFixed(1), att: +(att + 2).toFixed(0)  },
  { sem:'S1 2025', gpa,                            att                          },
]

const TL_DOT_CLASS = { alert:'tl-dot-alert', warn:'tl-dot-warn', info:'tl-dot-info', ok:'tl-dot-ok' }
const TL_ICONS     = { alert:'⚠️', warn:'🔶', info:'ℹ️', ok:'✅' }

export default function StudentProfile() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const { addToast } = useToast()

  const student = students.find(s => s.id === id) || students[0]
  if (!student) return <div className="empty-state"><span className="empty-icon">🔍</span><p>Student not found</p></div>

  const color     = RISK_COLORS[student.riskLevel] || '#718096'
  const trendData = TREND_DATA(student.gpa, student.att)
  const maxShap   = Math.max(...student.shap.map(f => Math.abs(f.shap)))

  const quickStats = [
    { label:'GPA',           value: student.gpa.toFixed(2),         suffix:'/ 10' },
    { label:'Attendance',    value: student.attendance.toFixed(0),   suffix:'%' },
    { label:'LMS Login',     value: `${student.lmsLoginDaysSince}d`, suffix: student.lmsLoginDaysSince > 7 ? '⚠️' : '✓' },
    { label:'Backlogs',      value: student.backlogs,                suffix:'' },
  ]

  return (
    <>
      {/* Back */}
      <button className="btn btn-ghost" style={{ marginBottom:'1rem' }} onClick={() => navigate(-1)}>
        ← Back to Dashboard
      </button>

      <div className="profile-layout">
        {/* LEFT column */}
        <div className="profile-hero">
          {/* ID card */}
          <div className="profile-id-card">
            <div className="profile-avatar-lg" style={{ background: student.avatarColor }}>
              {student.initials}
            </div>
            <div className="profile-name">{student.name}</div>
            <div className="profile-id">{student.id}</div>
            <div className="profile-dept">{student.dept} • Semester {student.sem}</div>

            {/* Risk gauge */}
            <div className="divider" />
            <div className="risk-gauge-wrap">
              <div className="gauge-label">AI Risk Score</div>
              <div className="gauge-score" style={{ color }}>{(student.riskScore * 100).toFixed(0)}</div>
              <div style={{ fontSize:'.75rem', color:'var(--text-sec)' }}>out of 100</div>
              <span className={`risk-pill risk-${student.riskLevel}`} style={{ marginTop:'.5rem' }}>
                {student.riskLevel} RISK
              </span>
              <div className="divider" style={{ marginTop:'.75rem' }} />
              <div style={{ fontSize:'.8rem', color:'var(--text-sec)', textAlign:'left', lineHeight:1.55 }}>
                {student.shap[0] && (
                  <><strong>Primary driver:</strong> {student.shap[0].feature} ({student.shap[0].shap > 0 ? 'increasing' : 'reducing'} risk)</>
                )}
              </div>
            </div>

            <div className="divider" />
            <div className="meta-list">
              {[
                ['Email',        student.email],
                ['Phone',        student.phone],
                ['Year',         `Year ${student.year}`],
                ['Scholarship',  student.scholarship ? '✅ Active' : '❌ None'],
                ['First Gen',    student.firstGen ? 'Yes' : 'No'],
                ['Fee Status',   student.feeStatus],
                ['GPA Trend',    student.gpaDelta >= 0 ? `▲ +${student.gpaDelta}` : `▼ ${student.gpaDelta}`],
                ['Wellbeing',    `${student.wellbeingScore.toFixed(1)} / 10`],
                ['Interventions',student.interventionCount],
                ['Last Contact', student.lastContact],
              ].map(([l, v]) => (
                <div className="meta-row" key={l}>
                  <span className="meta-label">{l}</span>
                  <span className="meta-val">{v}</span>
                </div>
              ))}
            </div>

            <div className="divider" />
            <div style={{ display:'flex', gap:'.5rem', flexWrap:'wrap' }}>
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/interventions')}>+ Log Session</button>
              <button className="btn btn-outline btn-sm" onClick={() => navigate('/chatbot')}>💬 Chat</button>
              <button className="btn btn-danger btn-sm" onClick={() => addToast(`Alert sent for ${student.name}`, 'warning')}>🚨 Alert</button>
            </div>
          </div>
        </div>

        {/* RIGHT column */}
        <div style={{ display:'flex', flexDirection:'column', gap:'1.1rem' }}>
          {/* Quick metrics */}
          <div className="metrics-grid-4">
            {quickStats.map(m => (
              <div className="metric-mini" key={m.label}>
                <div className="metric-mini-val">{m.value}<span style={{ fontSize:'.85rem', fontWeight:400, color:'var(--text-sec)' }}>{m.suffix}</span></div>
                <div className="metric-mini-label">{m.label}</div>
              </div>
            ))}
          </div>

          {/* SHAP Explanation */}
          <div className="card">
            <div className="card-title">🧠 AI Explanation (SHAP Values)</div>
            <p style={{ fontSize:'.8rem', color:'var(--text-sec)', marginBottom:'1rem', lineHeight:1.55 }}>
              The following factors are driving this student's risk score.
              <strong style={{ color:'var(--risk-high)' }}> Red bars</strong> increase risk,
              <strong style={{ color:'var(--risk-low)' }}> green bars</strong> reduce it.
            </p>
            <div className="shap-list">
              {student.shap.slice(0,8).map(f => {
                const pct = (Math.abs(f.shap) / maxShap * 100).toFixed(0)
                const pos = f.shap > 0
                return (
                  <div className="shap-item" key={f.feature}>
                    <div className="shap-header">
                      <span className="shap-name">{f.feature}</span>
                      <span className={pos ? 'shap-pos' : 'shap-neg'}>
                        {pos ? '+' : ''}{f.shap.toFixed(3)}
                      </span>
                    </div>
                    <div className="shap-track">
                      <div
                        className={`shap-fill ${pos ? 'shap-fill-pos' : 'shap-fill-neg'}`}
                        style={{ width: pct + '%' }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* GPA & Attendance trend */}
          <div className="card chart-card">
            <div className="chart-title">📉 GPA & Attendance Trend</div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={trendData} margin={{ top:5, right:15, left:-15, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.05)" />
                <XAxis dataKey="sem" tick={{ fill:'var(--text-sec)', fontSize:11 }} />
                <YAxis yAxisId="gpa" domain={[4,10]} tick={{ fill:'var(--text-sec)', fontSize:11 }} />
                <YAxis yAxisId="att" orientation="right" domain={[30,100]} tick={{ fill:'var(--text-sec)', fontSize:11 }} />
                <Tooltip contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 }} />
                <Line yAxisId="gpa" type="monotone" dataKey="gpa" stroke="#6c63ff" strokeWidth={2} dot={{ r:4 }} name="GPA" />
                <Line yAxisId="att" type="monotone" dataKey="att" stroke="#00d4aa" strokeWidth={2} dot={{ r:4 }} name="Attendance %" strokeDasharray="5 3" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Academic Timeline */}
          <div className="card">
            <div className="card-title">📅 Academic Timeline</div>
            <div className="timeline-list">
              {student.academicTimeline.map((item, i) => (
                <div className="timeline-item" key={i}>
                  <div className={`tl-dot ${TL_DOT_CLASS[item.type] || 'tl-dot-info'}`}>
                    {TL_ICONS[item.type] || 'ℹ️'}
                  </div>
                  <div className="tl-body">
                    <div className="tl-event">{item.event}</div>
                    <div className="tl-sub">{item.date}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
