import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { useAuth, useToast } from '../context/AppContext'

const MOTIVATIONAL_QUOTES = [
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius' },
  { text: 'Education is the passport to the future.', author: 'Malcolm X' },
  { text: 'Your limitation is only your imagination.', author: 'Unknown' },
  { text: 'The harder you work for something, the greater you will feel when you achieve it.', author: 'Unknown' },
]

const SUBJECTS = [
  { name:'Data Structures',     att:82, grade:'A',  credits:4 },
  { name:'Mathematics III',     att:71, grade:'B+', credits:3 },
  { name:'Operating Systems',   att:68, grade:'B',  credits:4 },
  { name:'Computer Networks',   att:90, grade:'A+', credits:3 },
  { name:'Software Engineering',att:75, grade:'A-', credits:3 },
  { name:'Database Systems',    att:60, grade:'C+', credits:4 },
]

const RADAR_DATA = [
  { subject:'Academic',    score:72 },
  { subject:'Attendance',  score:74 },
  { subject:'Engagement',  score:55 },
  { subject:'Financial',   score:90 },
  { subject:'Wellbeing',   score:62 },
  { subject:'Social',      score:68 },
]

const WELLBEING_QUESTIONS = [
  { q:'How are you feeling overall today?',    emojis:['😢','😕','😐','🙂','😊'] },
  { q:'How is your academic workload?',        emojis:['😰','😟','😐','👍','🌟'] },
  { q:'Have you been sleeping well?',          emojis:['😴','😶','😐','😴','😁'] },
  { q:'Do you feel supported by your college?',emojis:['😞','😕','😐','😊','🤩'] },
]

export default function StudentPortal() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { addToast } = useToast()
  const [selected, setSelected] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [myInfo, setMyInfo] = useState(null)
  const [showChangeModal, setShowChangeModal] = useState(false)
  const [changeReason, setChangeReason] = useState('')
  const [activeTab, setActiveTab] = useState('academics')
  const [dailyTips, setDailyTips] = useState([])
  const [moodAlert, setMoodAlert] = useState(null)
  const [quote] = useState(() => MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)])

  const sid = user?.student_id || user?.id || 'STU0001'

  // Fetch student info + counsellor assignment
  useEffect(() => {
    fetch(`/api/student/my-info?student_id=${sid}`)
      .then(r => r.json())
      .then(data => setMyInfo(data))
      .catch(() => {})
    // Fetch daily tips
    fetch(`/api/student/daily-tips?student_id=${sid}`)
      .then(r => r.json())
      .then(data => setDailyTips(data.tips || []))
      .catch(() => {})
  }, [sid])

  const handleSubmit = async () => {
    if (Object.keys(selected).length < WELLBEING_QUESTIONS.length) {
      addToast('Please answer all questions', 'error'); return
    }
    try {
      const res = await fetch('/api/student/mood-checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ student_id: sid, responses: selected }),
      })
      const data = await res.json()
      setSubmitted(true)
      if (data.alert) setMoodAlert(data.alert)
      addToast('Well-being check-in submitted! Thank you 💙', 'success')
    } catch {
      setSubmitted(true)
      addToast('Check-in saved locally. Thank you 💙', 'success')
    }
  }

  const handleRequestChange = async () => {
    if (!changeReason.trim()) { addToast('Please provide a reason', 'error'); return }
    const sid = user?.student_id || user?.id || 'STU0001'
    try {
      const res = await fetch('/api/student/request-change', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ student_id: sid, reason: changeReason }),
      })
      const data = await res.json()
      if (data.success) {
        addToast('Change request submitted! HOD will review it.', 'success')
        setShowChangeModal(false)
        setChangeReason('')
      }
    } catch { addToast('Failed to submit request', 'error') }
  }

  return (
    <>
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title">My Academic Dashboard</div>
          <div className="page-subtitle">Track your progress and access support resources</div>
        </div>
        <div style={{ display: 'flex', gap: '.5rem' }}>
          <button className="btn" onClick={() => navigate('/predict')}
            style={{ background:'var(--bg-700)', border:'1px solid var(--border)' }}>
            🔮 Self Assessment
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/chatbot')}>💬 AI Assistant</button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{ display:'flex', gap:'.5rem', marginBottom:'1.2rem' }}>
        {[
          { key:'academics', label:'📚 Academics' },
          { key:'support', label:'🤝 Get Help' },
          { key:'wellbeing', label:'💙 Wellbeing' },
        ].map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`btn ${activeTab === t.key ? 'btn-primary' : ''}`}
            style={activeTab !== t.key ? { background:'var(--bg-700)', border:'1px solid var(--border)' } : {}}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Personal KPIs */}
      <div className="kpi-grid">
        {[
          { label:'Current GPA',       value: myInfo?.risk?.gpa || '7.84', icon:'📊', color:'#6c63ff', note:'/ 10.0' },
          { label:'Avg Attendance',    value: myInfo?.risk?.class_attendance ? `${myInfo.risk.class_attendance}%` : '74%', icon:'📅', color:'#00d4aa', note:'Target 75%' },
          { label:'Risk Score',        value: myInfo?.risk?.risk_score ? `${myInfo.risk.risk_score}%` : 'N/A', icon:'⚡', color: myInfo?.risk?.risk_tier === 'Critical' ? '#e53e3e' : myInfo?.risk?.risk_tier === 'High' ? '#d69e2e' : '#38a169', note: myInfo?.risk?.risk_tier || 'Calculating' },
          { label:'Upcoming Sessions', value: myInfo?.upcoming_sessions?.length || 0, icon:'📅', color:'#38a169', note:'Scheduled' },
        ].map(k => (
          <div className="kpi-card" key={k.label}>
            <div className="kpi-accent" style={{ background:k.color }} />
            <span className="kpi-icon">{k.icon}</span>
            <div className="kpi-value" style={{ fontSize:'1.7rem' }}>{k.value}</div>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-change kpi-neutral">{k.note}</div>
          </div>
        ))}
      </div>

      {/* ──── ACADEMICS TAB ──── */}
      {activeTab === 'academics' && (
        <>
          {/* Quote of the day */}
          <div className="card" style={{ marginBottom: '1.2rem', background: 'linear-gradient(135deg, rgba(108,99,255,.08), rgba(72,187,120,.06))', border: '1px solid rgba(108,99,255,.15)' }}>
            <div style={{ fontSize: '.92rem', fontStyle: 'italic', color: 'var(--text-sec)', lineHeight: 1.6 }}>
              "{quote.text}"
            </div>
            <div style={{ fontSize: '.78rem', color: 'var(--text-sec)', marginTop: '.4rem', fontWeight: 500 }}>— {quote.author}</div>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 320px', gap:'1.4rem', marginBottom:'1.4rem' }}>
            <div className="card">
              <div className="card-title">📚 Subject-wise Performance</div>
              <div className="progress-cards" style={{ gridTemplateColumns:'1fr 1fr', gap:'.8rem' }}>
                {SUBJECTS.map(s => {
                  const color = s.att >= 75 ? '#38a169' : s.att >= 65 ? '#d69e2e' : '#e53e3e'
                  return (
                    <div className="subject-card" key={s.name}>
                      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'.4rem' }}>
                        <span className="subject-name" style={{ fontSize:'.82rem' }}>{s.name}</span>
                        <span style={{ fontWeight:800, color, fontSize:'.82rem' }}>{s.grade}</span>
                      </div>
                      <div className="subj-bar-wrap">
                        <div className="subj-bar-fill" style={{ width:s.att+'%', background:color }} />
                      </div>
                      <div style={{ display:'flex', justifyContent:'space-between' }}>
                        <span className="subj-pct">{s.att}% attendance</span>
                        <span className="subj-pct">{s.credits} credits</span>
                      </div>
                      {s.att < 75 && (
                        <div style={{ marginTop:'.35rem', fontSize:'.72rem', color:'var(--risk-high)', fontWeight:600 }}>
                          ⚠️ Below 75% threshold
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div className="card chart-card">
                <div className="chart-title">📡 Overall Performance Radar</div>
                <ResponsiveContainer width="100%" height={240}>
                  <RadarChart data={RADAR_DATA} cx="50%" cy="50%">
                    <PolarGrid stroke="rgba(255,255,255,.1)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill:'var(--text-sec)', fontSize:11 }} />
                    <Radar name="Score" dataKey="score" stroke="#6c63ff" fill="#6c63ff" fillOpacity={0.25} />
                    <Tooltip contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Daily Tips */}
          {dailyTips.length > 0 && (
            <div className="card" style={{ marginBottom: '1.4rem' }}>
              <div className="card-title">💡 Daily Study Tips & Advice</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '.8rem' }}>
                {dailyTips.map((t, i) => (
                  <div key={i} style={{
                    padding: '.8rem', borderRadius: '8px', background: 'var(--bg-700)', border: '1px solid var(--border)',
                    transition: 'border-color .2s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                    <div style={{ fontSize: '1.3rem', marginBottom: '.3rem' }}>{t.icon}</div>
                    <div style={{ fontWeight: 700, fontSize: '.85rem', marginBottom: '.25rem' }}>{t.title}</div>
                    <div style={{ fontSize: '.78rem', color: 'var(--text-sec)', lineHeight: 1.5 }}>{t.tip}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* ──── GET HELP TAB ──── */}
      {activeTab === 'support' && (
        <>
          {/* Assigned Counsellor Card */}
          <div className="card" style={{ marginBottom:'1.4rem' }}>
            <div className="card-title">👨‍⚕️ Your Assigned Counsellor</div>
            {myInfo?.counsellor ? (
              <div style={{ display:'flex', alignItems:'center', gap:'1.5rem', padding:'.5rem 0' }}>
                <div style={{
                  width:'70px', height:'70px', borderRadius:'50%',
                  background:'linear-gradient(135deg, #6c63ff, #48bb78)',
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize:'1.8rem', color:'#fff', fontWeight:700,
                }}>
                  {myInfo.counsellor.name.split(' ').map(w => w[0]).join('').slice(0,2)}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:'1.1rem' }}>{myInfo.counsellor.name}</div>
                  <div style={{ color:'var(--text-sec)', fontSize:'.85rem' }}>{myInfo.counsellor.specialization}</div>
                  <div style={{ color:'var(--text-sec)', fontSize:'.8rem', marginTop:'.2rem' }}>{myInfo.counsellor.email}</div>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:'.5rem' }}>
                  <button className="btn btn-primary" style={{ fontSize:'.82rem' }}
                    onClick={() => navigate('/chatbot')}>
                    📅 Schedule Session
                  </button>
                  <button className="btn" style={{ fontSize:'.78rem', background:'rgba(229,62,62,.1)', border:'1px solid rgba(229,62,62,.3)', color:'#e53e3e' }}
                    onClick={() => setShowChangeModal(true)}>
                    🔄 Request Change
                  </button>
                </div>
              </div>
            ) : (
              <p style={{ color:'var(--text-sec)' }}>A counsellor will be assigned to you shortly.</p>
            )}
          </div>

          {/* Upcoming Sessions */}
          {myInfo?.upcoming_sessions?.length > 0 && (
            <div className="card" style={{ marginBottom:'1.4rem' }}>
              <div className="card-title">📅 Upcoming Sessions</div>
              <div style={{ display:'flex', flexDirection:'column', gap:'.8rem' }}>
                {myInfo.upcoming_sessions.map((s, i) => (
                  <div key={i} style={{
                    display:'flex', alignItems:'center', gap:'1rem',
                    padding:'.8rem', borderRadius:'var(--radius-sm)',
                    background:'var(--bg-700)', border:'1px solid var(--border)',
                  }}>
                    <div style={{ fontSize:'1.5rem' }}>
                      {s.mode === 'video' ? '🎥' : s.mode === 'voice' ? '📞' : '💬'}
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600, fontSize:'.88rem' }}>{s.mode.toUpperCase()} Session with {s.counsellor_name}</div>
                      <div style={{ fontSize:'.78rem', color:'var(--text-sec)' }}>{s.scheduled_date} at {s.scheduled_time}</div>
                    </div>
                    <span className={`badge ${s.status === 'confirmed' ? 'badge-online' : 'badge-warning'}`}>
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Change Requests Status */}
          {myInfo?.change_requests?.length > 0 && (
            <div className="card" style={{ marginBottom:'1.4rem' }}>
              <div className="card-title">📬 Your Change Requests</div>
              {myInfo.change_requests.map((r, i) => (
                <div key={i} style={{
                  padding:'.6rem', borderRadius:'6px', marginBottom:'.5rem',
                  background:'var(--bg-700)', border:'1px solid var(--border)',
                  display:'flex', justifyContent:'space-between', alignItems:'center',
                }}>
                  <div>
                    <div style={{ fontSize:'.85rem' }}>From: {r.current_counsellor_name}</div>
                    <div style={{ fontSize:'.78rem', color:'var(--text-sec)' }}>Reason: {r.reason}</div>
                  </div>
                  <span className={`badge ${r.status === 'pending' ? 'badge-warning' : r.status === 'approved' ? 'badge-online' : 'badge-offline'}`}>
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Quick actions */}
          <div className="card">
            <div className="card-title">🔗 Support Resources</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:'.75rem' }}>
              {[
                { icon:'📞', title:'Talk to Counsellor',    desc:'Schedule chat/voice/video', action:() => navigate('/chatbot') },
                { icon:'🎓', title:'Scholarship Portal',     desc:'Apply for aid', action:() => addToast('Opening portal…','info') },
                { icon:'📖', title:'Academic Help Centre',   desc:'Tutors & study groups', action:() => addToast('Loading…','info') },
                { icon:'🤝', title:'Peer Mentoring',         desc:'Connect with seniors', action:() => addToast('Opening…','info') },
              ].map(r => (
                <button key={r.title} onClick={r.action} style={{
                  background:'var(--bg-700)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)',
                  padding:'1rem', textAlign:'left', cursor:'pointer', transition:'var(--t)', color:'var(--text-prim)',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor='var(--accent)'}
                onMouseLeave={e => e.currentTarget.style.borderColor='var(--border)'}
                >
                  <div style={{ fontSize:'1.3rem', marginBottom:'.4rem' }}>{r.icon}</div>
                  <div style={{ fontWeight:700, fontSize:'.88rem' }}>{r.title}</div>
                  <div style={{ fontSize:'.75rem', color:'var(--text-sec)', marginTop:'.2rem' }}>{r.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ──── WELLBEING TAB ──── */}
      {activeTab === 'wellbeing' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">💙 Monthly Well-being Check-in</h3>
            {submitted && <span className="badge badge-online">✓ Submitted</span>}
          </div>
          <p style={{ fontSize:'.83rem', color:'var(--text-sec)', marginBottom:'1.2rem' }}>
            Your responses are confidential and help counsellors provide better support.
          </p>
          {submitted ? (
            <div style={{ textAlign:'center', padding:'2rem', color:'var(--text-sec)' }}>
              <div style={{ fontSize:'2.5rem', marginBottom:'.5rem' }}>💙</div>
              <p style={{ fontWeight:600 }}>Thank you for sharing! Your responses have been recorded.</p>
              {moodAlert && (
                <div style={{
                  marginTop: '.8rem', padding: '.8rem', borderRadius: '8px',
                  background: 'rgba(229,62,62,.08)', border: '1px solid rgba(229,62,62,.2)',
                  fontSize: '.85rem', color: '#e53e3e', lineHeight: 1.5,
                }}>
                  ⚠️ {moodAlert}
                </div>
              )}
              <p style={{ fontSize:'.8rem', color:'var(--text-sec)', marginTop:'.4rem' }}>
                A counsellor may reach out if they think you'd benefit from support.
              </p>
              <button className="btn btn-primary" onClick={() => navigate('/chatbot')}
                style={{ marginTop: '1rem', fontSize: '.82rem' }}>
                🗣 Talk to AI Assistant
              </button>
            </div>
          ) : (
            <>
              <div className="wellbeing-grid">
                {WELLBEING_QUESTIONS.map((q, qi) => (
                  <div className="wellbeing-card" key={qi}>
                    <div className="wb-question">{q.q}</div>
                    <div className="emoji-row">
                      {q.emojis.map((e, ei) => (
                        <button
                          key={ei}
                          className={`emoji-btn ${selected[qi] === ei ? 'selected' : ''}`}
                          onClick={() => setSelected(prev => ({ ...prev, [qi]: ei }))}
                          title={`Option ${ei+1}`}
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <button className="btn btn-primary" style={{ marginTop:'1.2rem' }} onClick={handleSubmit}>
                Submit Check-in 💙
              </button>
            </>
          )}
        </div>
      )}

      {/* Change Counsellor Modal */}
      {showChangeModal && (
        <div style={{
          position:'fixed', inset:0, background:'rgba(0,0,0,.6)', display:'flex',
          alignItems:'center', justifyContent:'center', zIndex:1000,
        }} onClick={() => setShowChangeModal(false)}>
          <div className="card" style={{ width:'440px' }} onClick={e => e.stopPropagation()}>
            <div className="card-title">🔄 Request Counsellor Change</div>
            <p style={{ fontSize:'.85rem', color:'var(--text-sec)', margin:'1rem 0' }}>
              Your current counsellor: <b>{myInfo?.counsellor?.name || 'N/A'}</b><br/>
              The HOD will review your request and reassign you within 24 hours. Your request is confidential.
            </p>
            <label className="form-label">Reason for Change *</label>
            <textarea className="form-input" rows={3} placeholder="Please describe why you'd like a different counsellor…"
              value={changeReason} onChange={e => setChangeReason(e.target.value)}
              style={{ resize:'vertical', fontFamily:'inherit' }} />
            <div style={{ display:'flex', gap:'.5rem', marginTop:'1rem' }}>
              <button className="btn btn-primary" style={{ flex:1 }} onClick={handleRequestChange}>
                Submit Request
              </button>
              <button className="btn" style={{ background:'var(--bg-700)', border:'1px solid var(--border)' }}
                onClick={() => setShowChangeModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
