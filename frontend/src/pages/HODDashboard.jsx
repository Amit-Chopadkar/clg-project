import { useState, useEffect } from 'react'
import { useToast } from '../context/AppContext'

export default function HODDashboard() {
  const { addToast } = useToast()
  const [tab, setTab] = useState('overview')
  const [counsellors, setCounsellors] = useState([])
  const [studentsData, setStudentsData] = useState({ college_students:[], non_college_students:[], college_count:0, non_college_count:0 })
  const [changeRequests, setChangeRequests] = useState([])
  const [showAddModal, setShowAddModal] = useState(false)
  const [newCounsellor, setNewCounsellor] = useState({ name:'', email:'', password:'', specialization:'General', department:'CSE', max_students:25 })
  const [assignModal, setAssignModal] = useState({ open: false, counsellor_email: '' })
  const [assignIds, setAssignIds] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [cRes, sRes, rRes] = await Promise.all([
        fetch('/api/hod/counsellors'),
        fetch('/api/hod/students-overview'),
        fetch('/api/change-requests'),
      ])
      setCounsellors((await cRes.json()).counsellors || [])
      setStudentsData(await sRes.json())
      setChangeRequests((await rRes.json()).requests || [])
    } catch (err) { console.error(err) }
    setLoading(false)
  }

  const handleAddCounsellor = async () => {
    if (!newCounsellor.name || !newCounsellor.email) { addToast('Name and email are required', 'error'); return }
    try {
      const res = await fetch('/api/hod/add-counsellor', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCounsellor),
      })
      const data = await res.json()
      if (data.success) {
        addToast(`Counsellor ${newCounsellor.name} added! Credentials: ${newCounsellor.email} / ${newCounsellor.password}`, 'success')
        setShowAddModal(false)
        setNewCounsellor({ name:'', email:'', password:'', specialization:'General', department:'CSE', max_students:25 })
        loadData()
      } else { addToast(data.detail || 'Failed to add', 'error') }
    } catch { addToast('Server error', 'error') }
  }

  const handleAssign = async () => {
    const ids = assignIds.split(',').map(s => s.trim()).filter(Boolean)
    if (!ids.length) { addToast('Enter student IDs', 'error'); return }
    try {
      const res = await fetch('/api/hod/assign-students', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ counsellor_email: assignModal.counsellor_email, student_ids: ids }),
      })
      const data = await res.json()
      if (data.success) { addToast(data.message, 'success'); setAssignModal({ open:false, counsellor_email:'' }); loadData() }
    } catch { addToast('Failed to assign', 'error') }
  }

  const handleReviewRequest = async (requestId, action) => {
    try {
      const res = await fetch('/api/change-requests/review', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestId, action }),
      })
      const data = await res.json()
      if (data.success) { addToast(`Request ${action}`, 'success'); loadData() }
    } catch { addToast('Failed to review', 'error') }
  }

  const tierColor = { Critical:'#e53e3e', High:'#d69e2e', Medium:'#3182ce', Low:'#38a169' }

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">HOD Management Dashboard</div>
          <div className="page-subtitle">Manage counsellors, assign students, and review requests</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>+ Add Counsellor</button>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        {[
          { label:'Total Counsellors', value: counsellors.length, icon:'👨‍⚕️', color:'#6c63ff' },
          { label:'College Students', value: studentsData.college_count, icon:'🎓', color:'#38a169' },
          { label:'Non-College Students', value: studentsData.non_college_count, icon:'🌐', color:'#d69e2e' },
          { label:'Pending Requests', value: changeRequests.filter(r => r.status === 'pending').length, icon:'📬', color:'#e53e3e' },
        ].map(k => (
          <div className="kpi-card" key={k.label}>
            <div className="kpi-accent" style={{ background: k.color }} />
            <span className="kpi-icon">{k.icon}</span>
            <div className="kpi-value">{k.value}</div>
            <div className="kpi-label">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Tab navigation */}
      <div style={{ display:'flex', gap:'.5rem', marginBottom:'1.2rem' }}>
        {['overview','counsellors','college_students','non_college_students','requests'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`btn ${tab === t ? 'btn-primary' : ''}`}
            style={tab !== t ? { background:'var(--bg-700)', border:'1px solid var(--border)' } : {}}
          >
            {t === 'overview' ? '📊 Overview' :
             t === 'counsellors' ? '👨‍⚕️ Counsellors' :
             t === 'college_students' ? '🎓 College Students' :
             t === 'non_college_students' ? '🌐 Non-College' :
             '📬 Change Requests'}
          </button>
        ))}
      </div>

      {loading ? <div className="card" style={{ textAlign:'center', padding:'3rem' }}>Loading...</div> : (
        <>
          {/* Counsellors Tab */}
          {(tab === 'overview' || tab === 'counsellors') && (
            <div className="card" style={{ marginBottom:'1.4rem' }}>
              <div className="card-header">
                <h3 className="card-title">👨‍⚕️ Counsellor Management</h3>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr>
                    <th>Name</th><th>Email</th><th>Specialization</th><th>Department</th><th>Assigned Students</th><th>Actions</th>
                  </tr></thead>
                  <tbody>
                    {counsellors.map(c => (
                      <tr key={c.email}>
                        <td style={{ fontWeight:600 }}>{c.name}</td>
                        <td style={{ color:'var(--text-sec)', fontSize:'.82rem' }}>{c.email}</td>
                        <td><span className="badge badge-online">{c.specialization}</span></td>
                        <td>{c.department}</td>
                        <td>
                          <span style={{ fontWeight:700, color: c.assigned_count > 20 ? '#d69e2e' : '#38a169' }}>
                            {c.assigned_count}
                          </span>
                          <span style={{ color:'var(--text-sec)', fontSize:'.75rem' }}> / {c.max_students || 25}</span>
                        </td>
                        <td>
                          <button className="btn" style={{ fontSize:'.75rem', padding:'.3rem .6rem', background:'var(--bg-700)', border:'1px solid var(--border)' }}
                            onClick={() => { setAssignModal({ open:true, counsellor_email: c.email }); setAssignIds('') }}>
                            Assign Students
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* College Students Tab */}
          {(tab === 'overview' || tab === 'college_students') && (
            <div className="card" style={{ marginBottom:'1.4rem' }}>
              <div className="card-header">
                <h3 className="card-title">🎓 College Students ({studentsData.college_count})</h3>
              </div>
              <div className="table-wrap" style={{ maxHeight:'400px', overflow:'auto' }}>
                <table className="data-table">
                  <thead><tr>
                    <th>Student ID</th><th>Department</th><th>Risk</th><th>GPA</th><th>Attendance</th><th>Assigned Counsellor</th>
                  </tr></thead>
                  <tbody>
                    {studentsData.college_students.slice(0, 30).map(s => (
                      <tr key={s.student_id}>
                        <td style={{ fontWeight:600 }}>{s.student_id}</td>
                        <td>{s.department}</td>
                        <td>
                          <span className={`badge badge-${(s.risk_tier||'').toLowerCase()}`}
                            style={{ color: tierColor[s.risk_tier] || '#999' }}>
                            {s.risk_tier || 'N/A'} {s.risk_score ? `(${s.risk_score}%)` : ''}
                          </span>
                        </td>
                        <td>{s.gpa || 'N/A'}</td>
                        <td>{s.attendance ? `${s.attendance}%` : 'N/A'}</td>
                        <td style={{ fontSize:'.82rem' }}>{s.assigned_counsellor}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Non-College Students Tab */}
          {(tab === 'overview' || tab === 'non_college_students') && (
            <div className="card" style={{ marginBottom:'1.4rem' }}>
              <div className="card-header">
                <h3 className="card-title">🌐 Non-College Students ({studentsData.non_college_count})</h3>
                <span style={{ fontSize:'.78rem', color:'var(--text-sec)' }}>Auto-assigned to random counsellors</span>
              </div>
              <div className="table-wrap" style={{ maxHeight:'300px', overflow:'auto' }}>
                <table className="data-table">
                  <thead><tr>
                    <th>Student ID</th><th>Department</th><th>Risk</th><th>Assigned Counsellor</th>
                  </tr></thead>
                  <tbody>
                    {studentsData.non_college_students.slice(0, 20).map(s => (
                      <tr key={s.student_id}>
                        <td style={{ fontWeight:600 }}>{s.student_id}</td>
                        <td>{s.department}</td>
                        <td>
                          <span style={{ color: tierColor[s.risk_tier] || '#999', fontWeight:600 }}>
                            {s.risk_tier || 'N/A'}
                          </span>
                        </td>
                        <td style={{ fontSize:'.82rem' }}>{s.assigned_counsellor}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Change Requests Tab */}
          {(tab === 'overview' || tab === 'requests') && changeRequests.length > 0 && (
            <div className="card" style={{ marginBottom:'1.4rem' }}>
              <div className="card-header">
                <h3 className="card-title">📬 Counsellor Change Requests</h3>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr>
                    <th>Student</th><th>Current Counsellor</th><th>Reason</th><th>Status</th><th>Actions</th>
                  </tr></thead>
                  <tbody>
                    {changeRequests.map(r => (
                      <tr key={r.id}>
                        <td style={{ fontWeight:600 }}>{r.student_id}</td>
                        <td>{r.current_counsellor_name}</td>
                        <td style={{ maxWidth:'200px', fontSize:'.82rem' }}>{r.reason}</td>
                        <td>
                          <span className={`badge ${r.status === 'pending' ? 'badge-warning' : r.status === 'approved' ? 'badge-online' : 'badge-offline'}`}>
                            {r.status}
                          </span>
                        </td>
                        <td>
                          {r.status === 'pending' && (
                            <div style={{ display:'flex', gap:'.3rem' }}>
                              <button className="btn btn-primary" style={{ fontSize:'.72rem', padding:'.25rem .5rem' }}
                                onClick={() => handleReviewRequest(r.id, 'approved')}>✓ Approve</button>
                              <button className="btn" style={{ fontSize:'.72rem', padding:'.25rem .5rem', background:'rgba(229,62,62,.15)', border:'1px solid rgba(229,62,62,.3)', color:'#e53e3e' }}
                                onClick={() => handleReviewRequest(r.id, 'rejected')}>✕ Reject</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add Counsellor Modal */}
      {showAddModal && (
        <div style={{
          position:'fixed', inset:0, background:'rgba(0,0,0,.6)', display:'flex',
          alignItems:'center', justifyContent:'center', zIndex:1000,
        }} onClick={() => setShowAddModal(false)}>
          <div className="card" style={{ width:'480px', maxHeight:'90vh', overflow:'auto' }}
            onClick={e => e.stopPropagation()}>
            <div className="card-title">➕ Add New Counsellor</div>
            <div style={{ display:'flex', flexDirection:'column', gap:'1rem', marginTop:'1rem' }}>
              <div>
                <label className="form-label">Full Name *</label>
                <input className="form-input" placeholder="Dr. John Doe"
                  value={newCounsellor.name} onChange={e => setNewCounsellor(p => ({...p, name: e.target.value}))} />
              </div>
              <div>
                <label className="form-label">Email (will be login ID) *</label>
                <input className="form-input" type="email" placeholder="john@college.edu"
                  value={newCounsellor.email} onChange={e => setNewCounsellor(p => ({...p, email: e.target.value}))} />
              </div>
              <div>
                <label className="form-label">Password *</label>
                <input className="form-input" type="text" placeholder="Set initial password"
                  value={newCounsellor.password} onChange={e => setNewCounsellor(p => ({...p, password: e.target.value}))} />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
                <div>
                  <label className="form-label">Specialization</label>
                  <select className="form-input" value={newCounsellor.specialization}
                    onChange={e => setNewCounsellor(p => ({...p, specialization: e.target.value}))}>
                    <option>General</option><option>Academic & Career</option>
                    <option>Mental Health</option><option>Financial & Personal</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Department</label>
                  <select className="form-input" value={newCounsellor.department}
                    onChange={e => setNewCounsellor(p => ({...p, department: e.target.value}))}>
                    <option>CSE</option><option>ECE</option><option>MECH</option><option>CIVIL</option><option>MBA</option>
                  </select>
                </div>
              </div>
              <div style={{ display:'flex', gap:'.5rem', marginTop:'.5rem' }}>
                <button className="btn btn-primary" style={{ flex:1 }} onClick={handleAddCounsellor}>
                  Create Counsellor Account
                </button>
                <button className="btn" style={{ background:'var(--bg-700)', border:'1px solid var(--border)' }}
                  onClick={() => setShowAddModal(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign Students Modal */}
      {assignModal.open && (
        <div style={{
          position:'fixed', inset:0, background:'rgba(0,0,0,.6)', display:'flex',
          alignItems:'center', justifyContent:'center', zIndex:1000,
        }} onClick={() => setAssignModal({ open:false, counsellor_email:'' })}>
          <div className="card" style={{ width:'420px' }} onClick={e => e.stopPropagation()}>
            <div className="card-title">📋 Assign Students</div>
            <p style={{ fontSize:'.82rem', color:'var(--text-sec)', marginBottom:'1rem' }}>
              Assigning to: <b>{assignModal.counsellor_email}</b>
            </p>
            <label className="form-label">Student IDs (comma-separated)</label>
            <input className="form-input" placeholder="STU0001, STU0002, STU0003"
              value={assignIds} onChange={e => setAssignIds(e.target.value)} />
            <div style={{ display:'flex', gap:'.5rem', marginTop:'1rem' }}>
              <button className="btn btn-primary" style={{ flex:1 }} onClick={handleAssign}>Assign</button>
              <button className="btn" style={{ background:'var(--bg-700)', border:'1px solid var(--border)' }}
                onClick={() => setAssignModal({ open:false, counsellor_email:'' })}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
