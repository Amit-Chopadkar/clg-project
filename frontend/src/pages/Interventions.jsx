import { useState } from 'react'
import { INTERVENTIONS, students } from '../data/mockData'
import { useToast } from '../context/AppContext'

const TYPES    = ['Academic','Financial','Personal','Mental Health','Career','Administrative']
const OUTCOMES = ['Pending','Improving','Stable','Critical']

function OutcomeBadge({ outcome }) {
  const cls = {
    Improving:'outcome-improved', Stable:'outcome-stable',
    Critical:'outcome-critical', Pending:'outcome-pending',
  }
  return <span className={`outcome-badge ${cls[outcome]||'outcome-pending'}`}>{outcome}</span>
}

function Modal({ onClose, onSave }) {
  const [form, setForm] = useState({
    studentId:'', date: new Date().toISOString().split('T')[0],
    type:'Academic', notes:'', outcome:'Pending', followUp:'',
  })
  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal-box">
        <h3 className="modal-title">📋 Log Counselling Session</h3>
        <div className="modal-form">
          <div className="field-row">
            <div className="form-group">
              <label className="form-label">Student</label>
              <select className="form-input" value={form.studentId} onChange={e=>set('studentId',e.target.value)}>
                <option value="">Select student…</option>
                {students.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date</label>
              <input type="date" className="form-input" value={form.date} onChange={e=>set('date',e.target.value)} />
            </div>
          </div>
          <div className="field-row">
            <div className="form-group">
              <label className="form-label">Session Type</label>
              <select className="form-input" value={form.type} onChange={e=>set('type',e.target.value)}>
                {TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Outcome</label>
              <select className="form-input" value={form.outcome} onChange={e=>set('outcome',e.target.value)}>
                {OUTCOMES.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Session Notes</label>
            <textarea className="form-input" rows={4}
              placeholder="Describe the session, key discussion points, action items…"
              value={form.notes} onChange={e=>set('notes',e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Follow-up Date</label>
            <input type="date" className="form-input" value={form.followUp} onChange={e=>set('followUp',e.target.value)} />
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => onSave(form)}>Save Session</button>
        </div>
      </div>
    </div>
  )
}

export default function Interventions() {
  const { addToast } = useToast()
  const [list, setList]     = useState(INTERVENTIONS)
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter] = useState('all')

  const filtered = filter === 'all' ? list : list.filter(i => i.outcome === filter)

  const handleSave = (form) => {
    if (!form.studentId) { addToast('Please select a student', 'error'); return }
    const student = students.find(s => s.id === form.studentId)
    const newEntry = {
      id: `INT${String(list.length+1).padStart(3,'0')}`,
      studentId: form.studentId,
      studentName: student?.name || form.studentId,
      date: form.date,
      type: form.type,
      notes: form.notes,
      outcome: form.outcome,
      followUp: form.followUp,
      counsellor: 'Dr. Sarah Mehta',
    }
    setList(prev => [newEntry, ...prev])
    setShowModal(false)
    addToast(`Session logged for ${student?.name}`, 'success')
  }

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">Intervention Log</div>
          <div className="page-subtitle">Record and track all counselling sessions</div>
        </div>
        <div className="header-actions">
          <select className="filter-sel" value={filter} onChange={e=>setFilter(e.target.value)}>
            <option value="all">All Outcomes</option>
            {OUTCOMES.map(o=><option key={o}>{o}</option>)}
          </select>
          <button className="btn btn-primary" onClick={()=>setShowModal(true)}>+ New Session</button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="kpi-grid" style={{ gridTemplateColumns:'repeat(4,1fr)', marginBottom:'1.25rem' }}>
        {[
          { label:'Total Sessions', value:list.length,   color:'#6c63ff' },
          { label:'Improving',      value:list.filter(i=>i.outcome==='Improving').length, color:'#38a169' },
          { label:'Critical Cases', value:list.filter(i=>i.outcome==='Critical').length,  color:'#e53e3e' },
          { label:'Pending Follow-up',value:list.filter(i=>i.outcome==='Pending').length, color:'#d69e2e' },
        ].map(k => (
          <div className="kpi-card" key={k.label}>
            <div className="kpi-accent" style={{ background:k.color }} />
            <div className="kpi-value">{k.value}</div>
            <div className="kpi-label">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Date</th>
                <th>Type</th>
                <th>Notes</th>
                <th>Outcome</th>
                <th>Follow-up</th>
                <th>Counsellor</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign:'center', padding:'2.5rem', color:'var(--text-sec)' }}>No sessions found</td></tr>
              ) : filtered.map(row => (
                <tr key={row.id}>
                  <td style={{ color:'var(--text-sec)', fontSize:'.78rem' }}>{row.id}</td>
                  <td>
                    <div style={{ fontWeight:600 }}>{row.studentName}</div>
                    <div style={{ fontSize:'.74rem', color:'var(--text-sec)' }}>{row.studentId}</div>
                  </td>
                  <td style={{ fontSize:'.82rem', whiteSpace:'nowrap' }}>{row.date}</td>
                  <td><span className="tag">{row.type}</span></td>
                  <td style={{ maxWidth:220, fontSize:'.8rem', color:'var(--text-sec)', lineHeight:1.5 }}>
                    {row.notes.length > 90 ? row.notes.slice(0,90)+'…' : row.notes}
                  </td>
                  <td><OutcomeBadge outcome={row.outcome} /></td>
                  <td style={{ fontSize:'.78rem', color:'var(--text-sec)' }}>{row.followUp || '—'}</td>
                  <td style={{ fontSize:'.78rem' }}>{row.counsellor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && <Modal onClose={()=>setShowModal(false)} onSave={handleSave} />}
    </>
  )
}
