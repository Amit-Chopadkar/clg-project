import { useState } from 'react'
import { useToast } from '../context/AppContext'

const TIER_COLORS = { Critical: '#e53e3e', High: '#d69e2e', Medium: '#3182ce', Low: '#38a169' }
const STATUS_ICONS = { critical: '🔴', warning: '🟡', ok: '🟢' }

export default function PredictorForm() {
  const { addToast } = useToast()
  const [loading, setLoading]   = useState(false)
  const [schedLoading, setSchedLoading] = useState(false)
  const [step, setStep]         = useState(1)  // 1=input, 2=result+followup, 3=schedule
  const [result, setResult]     = useState(null)
  const [schedule, setSchedule] = useState(null)
  const [followUp, setFollowUp] = useState({})

  const [factors, setFactors] = useState({
    gender: 'Male', age: 19, first_gen_student: 0,
    gpa: 6.5, class_attendance: 75, assignment_submission_rate: 80,
    exam_attendance: 75, backlogs: 0, lms_logins_per_week: 4,
    library_visits_per_month: 2, wellbeing_score: 7, extracurricular: 1,
    fee_paid_on_time: 1, scholarship: 0, distance_km: 10, counsellor_sessions: 0,
  })

  const handleChange = (e) => {
    const val = e.target.type === 'range' || e.target.type === 'number'
      ? Number(e.target.value) : e.target.value
    setFactors(p => ({ ...p, [e.target.name]: val }))
  }

  // Step 1 → Run prediction
  const runPrediction = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(factors),
      })
      const data = await res.json()
      setResult(data)
      setStep(2)
      addToast(`Assessment complete — ${data.risk_tier} Risk (${data.risk_score}%)`, data.risk_tier === 'Low' ? 'success' : 'warning')
    } catch {
      addToast('Failed to connect to ML engine', 'error')
    }
    setLoading(false)
  }

  // Step 2 → Generate study schedule
  const generateSchedule = async () => {
    setSchedLoading(true)
    try {
      const res = await fetch('/api/predict/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...followUp,
          backlogs: factors.backlogs,
          gpa: factors.gpa,
          risk_tier: result?.risk_tier || 'Medium',
          assignment_submission_rate: factors.assignment_submission_rate,
        }),
      })
      const data = await res.json()
      setSchedule(data)
      setStep(3)
      addToast('Personalized study schedule generated!', 'success')
    } catch {
      addToast('Failed to generate schedule', 'error')
    }
    setSchedLoading(false)
  }

  const handleFollowUp = (id, val) => setFollowUp(p => ({ ...p, [id]: val }))

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">🧠 Self-Assessment & Study Planner</div>
          <div className="page-subtitle">
            {step === 1 && 'Step 1: Enter your current academic metrics for AI analysis'}
            {step === 2 && 'Step 2: Review your risk profile and answer follow-up questions'}
            {step === 3 && 'Step 3: Your personalized study schedule and action plan'}
          </div>
        </div>
        {/* Progress steps */}
        <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
          {[1,2,3].map(s => (
            <div key={s} style={{
              display: 'flex', gap: '.4rem', alignItems: 'center',
            }}>
              <div style={{
                width: '28px', height: '28px', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '.75rem', fontWeight: 700,
                background: step >= s ? 'var(--accent)' : 'var(--bg-700)',
                color: step >= s ? '#fff' : 'var(--text-sec)',
                transition: 'all .3s',
              }}>{s}</div>
              <span style={{ fontSize: '.75rem', color: step >= s ? 'var(--text-prim)' : 'var(--text-sec)', fontWeight: step === s ? 700 : 400 }}>
                {s === 1 ? 'Input' : s === 2 ? 'Analysis' : 'Schedule'}
              </span>
              {s < 3 && <div style={{ width: '30px', height: '2px', background: step > s ? 'var(--accent)' : 'var(--bg-700)', borderRadius: '1px' }} />}
            </div>
          ))}
        </div>
      </div>

      {/* ════════════ STEP 1: Input Form ════════════ */}
      {step === 1 && (
        <div className="card fade-in">
          <div className="card-title">📝 Academic & Personal Metrics</div>
          <form onSubmit={runPrediction} style={{ display: 'grid', gap: '1.2rem' }}>

            {/* Row 1: GPA + Attendance */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label className="form-label">GPA <b style={{ color: factors.gpa < 5 ? '#e53e3e' : factors.gpa < 7 ? '#d69e2e' : '#38a169' }}>{factors.gpa}</b></label>
                <input type="range" name="gpa" min="0" max="10" step="0.1" value={factors.gpa} onChange={handleChange} style={{ width: '100%', accentColor: 'var(--accent)' }} />
              </div>
              <div>
                <label className="form-label">Class Attendance <b style={{ color: factors.class_attendance < 50 ? '#e53e3e' : factors.class_attendance < 75 ? '#d69e2e' : '#38a169' }}>{factors.class_attendance}%</b></label>
                <input type="range" name="class_attendance" min="0" max="100" value={factors.class_attendance} onChange={handleChange} style={{ width: '100%', accentColor: 'var(--accent)' }} />
              </div>
            </div>

            {/* Row 2: Assignments + Exam Attendance */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label className="form-label">Assignment Submission <b>{factors.assignment_submission_rate}%</b></label>
                <input type="range" name="assignment_submission_rate" min="0" max="100" value={factors.assignment_submission_rate} onChange={handleChange} style={{ width: '100%', accentColor: 'var(--accent)' }} />
              </div>
              <div>
                <label className="form-label">Exam Attendance <b>{factors.exam_attendance}%</b></label>
                <input type="range" name="exam_attendance" min="0" max="100" value={factors.exam_attendance} onChange={handleChange} style={{ width: '100%', accentColor: 'var(--accent)' }} />
              </div>
            </div>

            {/* Row 3: Wellbeing + Distance */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label className="form-label">Wellbeing Score <b style={{ color: factors.wellbeing_score < 4 ? '#e53e3e' : '#38a169' }}>{factors.wellbeing_score}/10</b></label>
                <input type="range" name="wellbeing_score" min="1" max="10" value={factors.wellbeing_score} onChange={handleChange} style={{ width: '100%', accentColor: 'var(--accent)' }} />
              </div>
              <div>
                <label className="form-label">Distance from College <b>{factors.distance_km} km</b></label>
                <input type="range" name="distance_km" min="0" max="80" value={factors.distance_km} onChange={handleChange} style={{ width: '100%', accentColor: 'var(--accent)' }} />
              </div>
            </div>

            {/* Row 4: Numeric inputs */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
              <div>
                <label className="form-label">Backlogs</label>
                <input type="number" name="backlogs" className="form-input" min="0" max="15" value={factors.backlogs} onChange={handleChange} />
              </div>
              <div>
                <label className="form-label">LMS Logins / Week</label>
                <input type="number" name="lms_logins_per_week" className="form-input" min="0" max="30" value={factors.lms_logins_per_week} onChange={handleChange} />
              </div>
              <div>
                <label className="form-label">Library Visits / Month</label>
                <input type="number" name="library_visits_per_month" className="form-input" min="0" max="20" value={factors.library_visits_per_month} onChange={handleChange} />
              </div>
              <div>
                <label className="form-label">Counsellor Sessions</label>
                <input type="number" name="counsellor_sessions" className="form-input" min="0" max="10" value={factors.counsellor_sessions} onChange={handleChange} />
              </div>
            </div>

            {/* Row 5: Dropdowns */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
              <div>
                <label className="form-label">Gender</label>
                <select name="gender" className="form-input" value={factors.gender} onChange={handleChange}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="form-label">Extracurricular</label>
                <select name="extracurricular" className="form-input" value={factors.extracurricular} onChange={handleChange}>
                  <option value={1}>Yes</option><option value={0}>No</option>
                </select>
              </div>
              <div>
                <label className="form-label">Fee Paid On Time</label>
                <select name="fee_paid_on_time" className="form-input" value={factors.fee_paid_on_time} onChange={handleChange}>
                  <option value={1}>Yes</option><option value={0}>No</option>
                </select>
              </div>
              <div>
                <label className="form-label">Scholarship</label>
                <select name="scholarship" className="form-input" value={factors.scholarship} onChange={handleChange}>
                  <option value={1}>Yes</option><option value={0}>No</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}
              style={{ marginTop: '.5rem', padding: '.9rem', fontSize: '1rem', fontWeight: 700 }}>
              {loading ? '⏳ Running AI Analysis...' : '🧠 Analyze My Profile'}
            </button>
          </form>
        </div>
      )}

      {/* ════════════ STEP 2: Results + Follow-up ════════════ */}
      {step === 2 && result && (
        <div className="fade-in" style={{ display: 'grid', gap: '1.5rem' }}>
          {/* Result Summary */}
          <div className="card">
            <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {/* Risk Circle */}
              <div style={{
                background: `rgba(${result.risk_tier==='Low'?'56,161,105':result.risk_tier==='Medium'?'49,130,206':result.risk_tier==='High'?'214,158,46':'229,62,62'}, 0.1)`,
                border: `3px solid ${TIER_COLORS[result.risk_tier]}`,
                borderRadius: '50%', width: '130px', height: '130px', flexShrink: 0,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              }}>
                <div style={{ fontSize: '2.2rem', fontWeight: 800, color: TIER_COLORS[result.risk_tier] }}>{result.risk_score}%</div>
                <div style={{ fontSize: '.72rem', fontWeight: 600, color: TIER_COLORS[result.risk_tier] }}>Risk Score</div>
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '.3rem' }}>
                  Risk Tier: <span style={{ color: TIER_COLORS[result.risk_tier] }}>{result.risk_tier}</span>
                </div>
                <div style={{ fontSize: '.88rem', color: 'var(--text-sec)', lineHeight: 1.6 }}>
                  {result.risk_tier === 'Critical' && '⚠️ Your academic profile is in a critical state. Immediate action is required to prevent dropout.'}
                  {result.risk_tier === 'High' && '⚠️ Several risk factors are elevated. Focused intervention is recommended.'}
                  {result.risk_tier === 'Medium' && 'Some areas need attention. Consistent effort can bring you to a safe zone.'}
                  {result.risk_tier === 'Low' && '✅ You are in a good position. Keep maintaining your current habits!'}
                </div>
              </div>

              <button className="btn" onClick={() => { setStep(1); setResult(null); setSchedule(null) }}
                style={{ background: 'var(--bg-700)', border: '1px solid var(--border)', fontSize: '.78rem' }}>
                ← Re-assess
              </button>
            </div>
          </div>

          {/* Risk Breakdown */}
          {result.risk_breakdown && result.risk_breakdown.length > 0 && (
            <div className="card">
              <div className="card-title">📊 Detailed Risk Breakdown</div>
              <div style={{ display: 'grid', gap: '.6rem' }}>
                {result.risk_breakdown.map((item, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: '.8rem',
                    padding: '.7rem .9rem', borderRadius: '8px',
                    background: item.status === 'critical' ? 'rgba(229,62,62,0.08)' : item.status === 'warning' ? 'rgba(214,158,46,0.08)' : 'rgba(56,161,105,0.06)',
                    border: `1px solid ${item.status === 'critical' ? 'rgba(229,62,62,0.2)' : item.status === 'warning' ? 'rgba(214,158,46,0.2)' : 'rgba(56,161,105,0.15)'}`,
                  }}>
                    <span style={{ fontSize: '1.1rem' }}>{STATUS_ICONS[item.status]}</span>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '.85rem' }}>{item.factor}</div>
                      <div style={{ fontSize: '.8rem', color: 'var(--text-sec)' }}>{item.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Suggestions */}
          <div className="card">
            <div className="card-title">💡 AI Recommendations</div>
            <ul style={{ paddingLeft: '1.2rem', margin: 0, display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
              {result.ai_suggestions?.map((sug, i) => (
                <li key={i} style={{ fontSize: '.85rem', color: 'var(--text-sec)', lineHeight: 1.5 }}>{sug}</li>
              ))}
            </ul>
          </div>

          {/* Follow-up Questions */}
          {result.follow_up_questions && result.follow_up_questions.length > 0 && (
            <div className="card" style={{ border: '2px solid var(--accent)' }}>
              <div className="card-title">📋 Help Us Create Your Personalized Study Plan</div>
              <div style={{ fontSize: '.85rem', color: 'var(--text-sec)', marginBottom: '1rem' }}>
                Answer these questions so we can generate a custom study schedule based on your upcoming deadlines.
              </div>
              <div style={{ display: 'grid', gap: '1rem' }}>
                {result.follow_up_questions.map(q => (
                  <div key={q.id}>
                    <label className="form-label" style={{ marginBottom: '.3rem' }}>
                      {q.question} {q.required && <span style={{ color: '#e53e3e' }}>*</span>}
                    </label>
                    {q.type === 'date' && (
                      <input type="date" className="form-input" value={followUp[q.id] || ''}
                        onChange={e => handleFollowUp(q.id, e.target.value)} style={{ maxWidth: '250px' }} />
                    )}
                    {q.type === 'select' && (
                      <select className="form-input" value={followUp[q.id] || ''}
                        onChange={e => handleFollowUp(q.id, e.target.value)} style={{ maxWidth: '350px' }}>
                        <option value="">Select...</option>
                        {q.options?.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                    )}
                  </div>
                ))}
              </div>
              <button className="btn btn-primary" disabled={schedLoading}
                onClick={generateSchedule}
                style={{ marginTop: '1.2rem', padding: '.85rem', fontSize: '.95rem', fontWeight: 700 }}>
                {schedLoading ? '⏳ Generating Schedule...' : '📅 Generate My Study Schedule'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ════════════ STEP 3: Study Schedule ════════════ */}
      {step === 3 && schedule && (
        <div className="fade-in" style={{ display: 'grid', gap: '1.5rem' }}>
          {/* Summary */}
          <div className="card" style={{
            background: 'linear-gradient(135deg, rgba(108,99,255,0.12), rgba(72,187,120,0.08))',
            border: '1px solid var(--accent)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '.3rem' }}>📅 Your Personalized Study Plan</div>
                <div style={{ fontSize: '.88rem', color: 'var(--text-sec)' }}>{schedule.summary}</div>
              </div>
              <div style={{ display: 'flex', gap: '.5rem' }}>
                <button className="btn" onClick={() => setStep(2)}
                  style={{ background: 'var(--bg-700)', border: '1px solid var(--border)', fontSize: '.78rem' }}>
                  ← Back to Results
                </button>
                <button className="btn" onClick={() => { setStep(1); setResult(null); setSchedule(null) }}
                  style={{ background: 'var(--bg-700)', border: '1px solid var(--border)', fontSize: '.78rem' }}>
                  ↺ New Assessment
                </button>
              </div>
            </div>
          </div>

          {/* Priority Actions */}
          {schedule.priority_actions?.length > 0 && (
            <div className="card">
              <div className="card-title">🚨 Priority Actions</div>
              <div style={{ display: 'grid', gap: '.6rem' }}>
                {schedule.priority_actions.map((a, i) => (
                  <div key={i} style={{
                    display: 'flex', gap: '.7rem', alignItems: 'flex-start',
                    padding: '.7rem .9rem', borderRadius: '8px',
                    background: a.priority === 'URGENT' ? 'rgba(229,62,62,0.08)' : a.priority === 'HIGH' ? 'rgba(214,158,46,0.08)' : 'rgba(49,130,206,0.06)',
                    border: `1px solid ${a.priority === 'URGENT' ? 'rgba(229,62,62,0.25)' : a.priority === 'HIGH' ? 'rgba(214,158,46,0.25)' : 'rgba(49,130,206,0.15)'}`,
                  }}>
                    <span style={{
                      fontSize: '.68rem', fontWeight: 800, padding: '.2rem .5rem', borderRadius: '4px',
                      background: a.priority === 'URGENT' ? '#e53e3e' : a.priority === 'HIGH' ? '#d69e2e' : '#3182ce',
                      color: '#fff', whiteSpace: 'nowrap',
                    }}>{a.priority}</span>
                    <div>
                      <div style={{ fontSize: '.85rem', fontWeight: 600, textTransform: 'capitalize', marginBottom: '.15rem' }}>{a.type}</div>
                      <div style={{ fontSize: '.82rem', color: 'var(--text-sec)' }}>{a.action}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upcoming Deadlines */}
          {schedule.schedule_items?.length > 0 && (
            <div className="card">
              <div className="card-title">⏰ Your Upcoming Deadlines</div>
              <div style={{ display: 'grid', gap: '.6rem' }}>
                {schedule.schedule_items.map((item, i) => (
                  <div key={i} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '.8rem 1rem', borderRadius: '8px', background: 'var(--bg-700)',
                    border: `1px solid ${item.urgency === 'critical' ? 'rgba(229,62,62,.25)' : item.urgency === 'high' ? 'rgba(214,158,46,.2)' : 'var(--border)'}`,
                  }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '.88rem' }}>{item.event}</div>
                      <div style={{ fontSize: '.78rem', color: 'var(--text-sec)', marginTop: '.15rem' }}>{item.study_tip}</div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{
                        fontSize: '1.2rem', fontWeight: 800,
                        color: item.urgency === 'critical' ? '#e53e3e' : item.urgency === 'high' ? '#d69e2e' : '#38a169',
                      }}>{item.days_left}</div>
                      <div style={{ fontSize: '.7rem', color: 'var(--text-sec)' }}>days left</div>
                      <div style={{ fontSize: '.72rem', color: 'var(--text-sec)' }}>{item.date}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Daily Time Table */}
          <div className="card">
            <div className="card-title">📖 Suggested Daily Schedule ({schedule.available_hours}h/day)</div>
            <div style={{ display: 'grid', gap: '.5rem' }}>
              {schedule.daily_plan?.map((slot, i) => (
                <div key={i} style={{
                  display: 'flex', gap: '.8rem', alignItems: 'center',
                  padding: '.65rem .9rem', borderRadius: '8px',
                  background: slot.priority === 'critical' ? 'rgba(229,62,62,0.06)' : slot.priority === 'high' ? 'rgba(214,158,46,0.06)' : slot.priority === 'wellness' ? 'rgba(72,187,120,0.06)' : 'var(--bg-700)',
                  borderLeft: `3px solid ${slot.priority === 'critical' ? '#e53e3e' : slot.priority === 'high' ? '#d69e2e' : slot.priority === 'wellness' ? '#48bb78' : 'var(--accent)'}`,
                }}>
                  <div style={{ fontWeight: 700, fontSize: '.82rem', minWidth: '130px', color: 'var(--accent)' }}>{slot.block}</div>
                  <div style={{ fontSize: '.85rem', color: 'var(--text-sec)' }}>{slot.task}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Challenge Advice */}
          {schedule.challenge_advice && (
            <div className="card" style={{ background: 'rgba(108,99,255,0.06)', border: '1px solid rgba(108,99,255,0.2)' }}>
              <div className="card-title">💪 Advice for Your Biggest Challenge</div>
              <div style={{ fontSize: '.88rem', color: 'var(--text-sec)', lineHeight: 1.6 }}>
                {schedule.challenge_advice}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '.88rem', color: 'var(--text-sec)', marginBottom: '.8rem' }}>
              Need more support? Talk to your counsellor or use the AI Assistant.
            </div>
            <div style={{ display: 'flex', gap: '.5rem', justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={() => window.location.href = '/chatbot'} style={{ fontSize: '.82rem' }}>
                🗣 Talk to AI Assistant
              </button>
              <button className="btn" onClick={() => window.location.href = '/student-portal'}
                style={{ background: 'var(--bg-700)', border: '1px solid var(--border)', fontSize: '.82rem' }}>
                📋 View My Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
