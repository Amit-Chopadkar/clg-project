import { useState, useRef, useEffect } from 'react'
import { useAuth, useToast } from '../context/AppContext'

const QUICK_CHIPS = [
  { label: '👋 Hello',                msg: 'Hello' },
  { label: '😟 Exam stress',          msg: 'I am feeling stressed about my exams' },
  { label: '💸 Financial issues',     msg: 'I have financial problems' },
  { label: '🗣 Talk to someone',      msg: 'I want to talk to someone' },
  { label: '📅 Book a session',       msg: 'I want to book a session with my counsellor' },
  { label: '📚 Study resources',      msg: 'What study resources are available?' },
  { label: '⚠️ Feeling like quitting',msg: 'I feel like dropping out' },
  { label: '🔄 Change counsellor',    msg: 'I want to change my counsellor' },
]

export default function Chatbot() {
  const { user }     = useAuth()
  const { addToast } = useToast()

  const [messages, setMessages] = useState([{
    id: 1, from: 'bot', time: new Date(),
    text: `Hi ${user?.name?.split(' ')[0] || 'there'}! 👋\n\nI'm your AI support assistant. Everything you share here is strictly confidential.\n\nI can help you with:\n• Academic stress and study strategies\n• Financial concerns and scholarships\n• Booking a counselling session (chat, voice, or video)\n• Anything else you're going through\n\nHow are you feeling today?`,
    actions: [],
  }])
  const [input, setInput]       = useState('')
  const [typing, setTyping]     = useState(false)
  const [crisisMode, setCrisisMode] = useState(false)
  const [showScheduler, setShowScheduler] = useState(false)
  const [scheduleForm, setScheduleForm]   = useState({ mode: 'chat', date: '', time: '3:00 PM', reason: '' })
  const [counsellorInfo, setCounsellorInfo] = useState(null)
  const bottomRef = useRef(null)
  const msgCount  = useRef(1)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, typing])

  // Load assigned counsellor
  useEffect(() => {
    const sid = user?.student_id || user?.id || ''
    if (!sid) return
    fetch(`/api/student/my-info?student_id=${sid}`)
      .then(r => r.json())
      .then(d => { if (d.counsellor) setCounsellorInfo(d.counsellor) })
      .catch(() => {})
  }, [user])

  const sendMessage = async (text = input) => {
    if (!text.trim()) return
    setMessages(prev => [...prev, { id: ++msgCount.current, from: 'user', time: new Date(), text: text.trim(), actions: [] }])
    setInput('')
    setTyping(true)
    await new Promise(r => setTimeout(r, 700 + Math.random() * 500))
    setTyping(false)

    let reply   = ''
    let actions = []
    let openScheduler = false

    try {
      const res  = await fetch('/api/chatbot/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: user?.id || 'anon',
          message:    text.trim(),
          student_id: user?.student_id || user?.id || '',
        }),
      })
      const data = await res.json()
      reply         = data.reply
      actions       = data.actions || []
      openScheduler = data.show_schedule === true

      if (data.crisis) setCrisisMode(true)
      // Only open the full scheduler panel when backend explicitly says show_schedule: true
      // (i.e., student said "book a session" / "talk to someone")
      if (openScheduler) setShowScheduler(true)

    } catch {
      reply = getFallbackReply(text)
    }

    setMessages(prev => [...prev, {
      id: ++msgCount.current, from: 'bot', time: new Date(),
      text: reply, actions,
    }])
  }

  // Fallback when backend is offline
  const getFallbackReply = (text) => {
    const t = text.toLowerCase()
    if (/(hello|hi|hey)/i.test(t))    return "Hello! I'm having connectivity issues right now, but I'm still here. What can I help you with?"
    if (/(stress|exam|fail|marks)/i.test(t)) return "Exam stress is very common. Try breaking your syllabus into small daily targets and take 20-minute breaks. If it gets too overwhelming, say 'talk to someone' to book a session with your counsellor."
    if (/(fee|money|financial)/i.test(t))    return "Financial stress is tough. The college has emergency relief funds and instalment plans available. Say 'talk to someone' to connect with your counsellor about it."
    if (/(quit|dropout|give up)/i.test(t))   return "I'm glad you reached out. Please don't make any decisions right now — say 'talk to someone' and I'll connect you to your counsellor immediately. You're not alone. 💙"
    if (/(talk|session|book|meet|voice|video|call)/i.test(t)) return "I'd love to help you book a session! I'm having connectivity issues right now. Please try again in a moment."
    return "Thank you for sharing. I'm having temporary connectivity issues. Please try again shortly, or call iCall at 9152987821 if you need immediate support."
  }

  const handleScheduleSession = async () => {
    const sid = user?.student_id || user?.id || 'STU0001'
    try {
      const res  = await fetch('/api/sessions/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id:     sid,
          mode:           scheduleForm.mode,
          preferred_date: scheduleForm.date,
          preferred_time: scheduleForm.time,
          reason:         scheduleForm.reason,
        }),
      })
      const data = await res.json()
      if (data.success) {
        addToast(`Session confirmed via ${scheduleForm.mode} with ${data.session.counsellor_name}!`, 'success')
        setShowScheduler(false)
        setMessages(prev => [...prev, {
          id: ++msgCount.current, from: 'bot', time: new Date(), actions: [],
          text: `Session Confirmed!\n\nDate: ${data.session.scheduled_date}\nTime: ${data.session.scheduled_time}\nCounsellor: ${data.session.counsellor_name}\nMode: ${data.session.mode.toUpperCase()}\n\nYou'll receive a reminder before the session. Take care! 💙`,
        }])
      }
    } catch { addToast('Failed to schedule. Please try again.', 'error') }
  }

  const fmtTime = d => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="chatbot-layout">
      {/* ── Main Chat Panel ── */}
      <div className="card chat-card" style={{ padding: 0, overflow: 'hidden' }}>

        {/* Crisis banner */}
        {crisisMode && (
          <div style={{ background: 'rgba(229,62,62,.12)', borderBottom: '1px solid rgba(229,62,62,.3)', padding: '.7rem 1.2rem', fontSize: '.82rem', color: 'var(--risk-critical)', fontWeight: 600 }}>
            🚨 Crisis alert active — your counsellor has been notified. Support is on the way. 💙
          </div>
        )}

        {/* Messages area */}
        <div className="chat-messages">
          {messages.map(msg => (
            <div key={msg.id} className={`chat-msg ${msg.from === 'user' ? 'chat-msg-user' : 'chat-msg-bot'}`}>
              {msg.from === 'bot' && <div className="chat-avatar">🤖</div>}
              <div style={{ maxWidth: '75%' }}>
                <div className="chat-bubble" style={{ whiteSpace: 'pre-line' }}>{msg.text}</div>

                {/* Action buttons rendered INSIDE the message bubble area */}
                {msg.actions && msg.actions.length > 0 && (
                  <div style={{ display: 'flex', gap: '.5rem', marginTop: '.5rem', flexWrap: 'wrap' }}>
                    {msg.actions.map((action, i) => {
                      // offer_schedule / urgent_schedule → open the scheduler
                      if (action.type === 'offer_schedule' || action.type === 'urgent_schedule') {
                        return (
                          <button key={i}
                            onClick={() => { setShowScheduler(true) }}
                            style={{
                              background: 'linear-gradient(135deg, #6c63ff, #48bb78)',
                              border: 'none', borderRadius: '6px', padding: '.4rem .8rem',
                              color: '#fff', fontSize: '.78rem', fontWeight: 700, cursor: 'pointer',
                              display: 'flex', alignItems: 'center', gap: '.3rem',
                            }}>
                            📅 {action.label}
                          </button>
                        )
                      }
                      // change_counsellor → navigate to student portal
                      if (action.type === 'change_counsellor') {
                        return (
                          <button key={i}
                            onClick={() => window.location.href = '/student-portal'}
                            style={{
                              background: 'rgba(108,99,255,.15)', border: '1px solid var(--accent)',
                              borderRadius: '6px', padding: '.4rem .8rem', color: 'var(--accent)',
                              fontSize: '.78rem', fontWeight: 700, cursor: 'pointer',
                            }}>
                            🔄 {action.label}
                          </button>
                        )
                      }
                      // crisis_alert → just show a badge
                      if (action.type === 'crisis_alert') {
                        return (
                          <span key={i} style={{ background: 'rgba(229,62,62,.2)', border: '1px solid rgba(229,62,62,.4)', borderRadius: '6px', padding: '.3rem .7rem', color: '#e53e3e', fontSize: '.78rem', fontWeight: 700 }}>
                            🚨 {action.label}
                          </span>
                        )
                      }
                      return null
                    })}
                  </div>
                )}

                <div className="chat-time">{fmtTime(msg.time)}</div>
              </div>
              {msg.from === 'user' && <div className="chat-avatar">👤</div>}
            </div>
          ))}

          {/* Typing indicator */}
          {typing && (
            <div className="chat-msg chat-msg-bot">
              <div className="chat-avatar">🤖</div>
              <div className="chat-bubble">
                <div className="typing-indicator">
                  <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* ── Schedule Session Panel (only shown when explicitly triggered) ── */}
        {showScheduler && (
          <div style={{ background: 'rgba(108,99,255,0.08)', borderTop: '1px solid var(--border)', padding: '1rem 1.2rem' }}>
            <div style={{ fontWeight: 700, fontSize: '.9rem', marginBottom: '.8rem', color: 'var(--accent)' }}>
              📅 Schedule a Counselling Session
              {counsellorInfo && <span style={{ fontSize: '.78rem', color: 'var(--text-sec)', fontWeight: 400, marginLeft: '.5rem' }}>with {counsellorInfo.name}</span>}
            </div>

            {/* Mode selector */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '.6rem', marginBottom: '.8rem' }}>
              {[
                { value: 'chat',  icon: '💬', label: 'Chat' },
                { value: 'voice', icon: '📞', label: 'Voice Call' },
                { value: 'video', icon: '🎥', label: 'Video Call' },
              ].map(m => (
                <button key={m.value} onClick={() => setScheduleForm(p => ({ ...p, mode: m.value }))}
                  style={{
                    padding: '.6rem', borderRadius: '8px', cursor: 'pointer', fontSize: '.82rem',
                    border: `2px solid ${scheduleForm.mode === m.value ? 'var(--accent)' : 'var(--border)'}`,
                    background: scheduleForm.mode === m.value ? 'rgba(108,99,255,0.15)' : 'var(--bg-input)',
                    color: 'var(--text-prim)', fontWeight: 700, transition: 'all .2s',
                  }}>
                  <div style={{ fontSize: '1.3rem', marginBottom: '.2rem' }}>{m.icon}</div>
                  {m.label}
                </button>
              ))}
            </div>

            {/* Date + Time */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem', marginBottom: '.6rem' }}>
              <input type="date" className="form-input" value={scheduleForm.date}
                onChange={e => setScheduleForm(p => ({ ...p, date: e.target.value }))}
                style={{ fontSize: '.82rem' }}
              />
              <select className="form-input" value={scheduleForm.time}
                onChange={e => setScheduleForm(p => ({ ...p, time: e.target.value }))}
                style={{ fontSize: '.82rem' }}>
                <option>09:00 AM</option>
                <option>10:00 AM</option>
                <option>11:30 AM</option>
                <option>02:00 PM</option>
                <option>03:00 PM</option>
                <option>04:00 PM</option>
                <option>05:00 PM</option>
              </select>
            </div>

            {/* Reason */}
            <input type="text" className="form-input" placeholder="Reason / topic (optional)"
              value={scheduleForm.reason}
              onChange={e => setScheduleForm(p => ({ ...p, reason: e.target.value }))}
              style={{ fontSize: '.82rem', marginBottom: '.6rem' }}
            />

            <div style={{ display: 'flex', gap: '.5rem' }}>
              <button className="btn btn-primary" onClick={handleScheduleSession} style={{ flex: 1 }}>
                Confirm Session ✅
              </button>
              <button className="btn" onClick={() => setShowScheduler(false)}
                style={{ background: 'var(--bg-700)', border: '1px solid var(--border)' }}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Quick Chips */}
        <div className="chat-quick-row">
          {QUICK_CHIPS.map(c => (
            <button key={c.label} className="quick-chip" onClick={() => sendMessage(c.msg)}>
              {c.label}
            </button>
          ))}
        </div>

        {/* Input row */}
        <div className="chat-footer">
          <div className="chat-input-row">
            <input
              className="chat-input"
              placeholder="Type your message… (Enter to send)"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
            />
            <button className="btn btn-primary" onClick={() => sendMessage()}>Send ➤</button>
          </div>
          <div style={{ fontSize: '.72rem', color: 'var(--text-sec)', marginTop: '.4rem' }}>
            🔒 All conversations are confidential. Crisis keywords trigger an immediate counsellor alert.
          </div>
        </div>
      </div>

      {/* ── Right Sidebar ── */}
      <div className="chat-sidebar">
        {/* Counsellor card */}
        <div className="card">
          <div className="card-title">👨‍⚕️ Your Counsellor</div>
          {counsellorInfo ? (
            <div style={{ fontSize: '.85rem' }}>
              <div style={{ fontWeight: 700, marginBottom: '.25rem' }}>{counsellorInfo.name}</div>
              <div style={{ color: 'var(--text-sec)', fontSize: '.78rem' }}>{counsellorInfo.specialization}</div>
              <div style={{ color: 'var(--text-sec)', fontSize: '.78rem', marginTop: '.15rem' }}>{counsellorInfo.email}</div>
              <button className="btn btn-primary" onClick={() => setShowScheduler(true)}
                style={{ marginTop: '.8rem', width: '100%', fontSize: '.78rem' }}>
                📅 Book Session
              </button>
            </div>
          ) : (
            <div style={{ fontSize: '.82rem', color: 'var(--text-sec)' }}>
              Counsellor will be assigned shortly.
              <button className="btn btn-primary" onClick={() => setShowScheduler(true)}
                style={{ marginTop: '.8rem', width: '100%', fontSize: '.78rem' }}>
                📅 Book Session
              </button>
            </div>
          )}
        </div>

        {/* Session info */}
        <div className="card">
          <div className="card-title">📋 Session Info</div>
          <div className="session-info-list">
            {[
              ['User',      user?.name || 'Anonymous'],
              ['Session',   `#${Date.now().toString(36).toUpperCase().slice(-6)}`],
              ['Started',   new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })],
              ['Messages',  messages.length],
              ['Sentiment', crisisMode ? '🔴 Crisis' : messages.length > 4 ? '🟡 Concerned' : '🟢 Stable'],
            ].map(([l, v]) => (
              <div className="si-row" key={l}>
                <span style={{ color: 'var(--text-sec)' }}>{l}</span>
                <span style={{ fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Crisis contacts */}
        <div className="card">
          <div className="card-title">🆘 Crisis Contacts</div>
          <div className="crisis-list">
            {[
              { icon: '📞', name: 'iCall',                num: '9152987821' },
              { icon: '📞', name: 'Vandrevala Foundation', num: '1860-2662-345' },
              { icon: '🏥', name: 'NIMHANS',              num: '080-46110007' },
              { icon: '💬', name: 'Snehi',                num: '044-24640050' },
            ].map(c => (
              <div className="crisis-item" key={c.name}>
                <span className="crisis-icon">{c.icon}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '.82rem' }}>{c.name}</div>
                  <div style={{ color: 'var(--text-sec)', fontSize: '.77rem' }}>{c.num}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
