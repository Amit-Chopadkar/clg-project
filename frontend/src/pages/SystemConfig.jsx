import { useState } from 'react'
import { INTEGRATIONS, AUDIT_LOGS } from '../data/mockData'
import { useToast } from '../context/AppContext'

function Toggle({ checked, onChange }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="toggle-track" />
    </label>
  )
}

export default function SystemConfig() {
  const { addToast } = useToast()
  const [threshHigh, setThreshHigh] = useState(70)
  const [threshCrit, setThreshCrit] = useState(85)
  const [drift,  setDrift]  = useState(true)
  const [notify, setNotify] = useState(true)
  const [mfa,    setMfa]    = useState(true)
  const [audit,  setAudit]  = useState(true)

  const MODEL_METRICS = [
    { label:'Precision', value:89, target:85 },
    { label:'Recall',    value:84, target:80 },
    { label:'AUC-ROC',   value:92, target:88 },
    { label:'F1 Score',  value:86, target:82 },
  ]

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">System Configuration</div>
          <div className="page-subtitle">Integrations · Model settings · Security · Audit logs</div>
        </div>
        <div className="header-actions">
          <span className="badge badge-live">● System Healthy</span>
        </div>
      </div>

      <div className="settings-cols">
        {/* ── Data Integrations ── */}
        <div className="card">
          <div className="card-title">🔗 Data Integrations</div>
          {INTEGRATIONS.map(int => (
            <div className="integration-row" key={int.name}>
              <div>
                <div style={{ fontWeight:600, fontSize:'.85rem' }}>
                  <span className={`int-dot ${int.status === 'online' ? 'int-online' : int.status === 'offline' ? 'int-offline' : 'int-warn'}`} />
                  {int.name}
                </div>
                <div style={{ fontSize:'.74rem', color:'var(--text-sec)', marginTop:'2px' }}>
                  {int.desc} · Last sync: {int.lastSync}
                </div>
              </div>
              <div style={{ display:'flex', gap:'.4rem' }}>
                <button
                  className="act-btn act-view"
                  onClick={() => addToast(`Testing connection to ${int.name}…`, 'info')}
                >Test</button>
                <button
                  className="act-btn act-log"
                  onClick={() => addToast(`Syncing ${int.name}…`, 'info')}
                >Sync</button>
              </div>
            </div>
          ))}
        </div>

        {/* ── Model Settings ── */}
        <div className="card">
          <div className="card-title">🤖 ML Model Settings</div>

          <div className="setting-item">
            <span className="setting-label">Alert Threshold — HIGH Risk</span>
            <div style={{ display:'flex', alignItems:'center', gap:'.6rem' }}>
              <input
                type="range" min={50} max={90} value={threshHigh}
                onChange={e => setThreshHigh(+e.target.value)}
                style={{ width:90, accentColor:'var(--accent)' }}
              />
              <span style={{ fontWeight:700, minWidth:36 }}>{threshHigh}%</span>
            </div>
          </div>

          <div className="setting-item">
            <span className="setting-label">Alert Threshold — CRITICAL Risk</span>
            <div style={{ display:'flex', alignItems:'center', gap:'.6rem' }}>
              <input
                type="range" min={70} max={99} value={threshCrit}
                onChange={e => setThreshCrit(+e.target.value)}
                style={{ width:90, accentColor:'var(--accent)' }}
              />
              <span style={{ fontWeight:700, minWidth:36 }}>{threshCrit}%</span>
            </div>
          </div>

          <div className="setting-item">
            <span className="setting-label">Retraining Frequency</span>
            <select className="filter-sel">
              <option>Every Semester</option>
              <option>Monthly</option>
              <option>On Drift Detected</option>
            </select>
          </div>

          <div className="setting-item">
            <span className="setting-label">Drift Detection (EvidentlyAI)</span>
            <Toggle checked={drift} onChange={() => setDrift(p => !p)} />
          </div>

          <div className="setting-item">
            <span className="setting-label">Batch Run Schedule</span>
            <select className="filter-sel"><option>Daily 02:00 AM</option><option>Weekly</option></select>
          </div>

          <div className="setting-item">
            <span className="setting-label">SHAP Explanations</span>
            <Toggle checked={true} onChange={() => addToast('SHAP is required and cannot be disabled', 'warning')} />
          </div>

          <button
            className="btn btn-primary btn-sm"
            style={{ marginTop:'1rem' }}
            onClick={() => addToast('Model settings saved successfully', 'success')}
          >
            Save Settings
          </button>
        </div>

        {/* ── Model Performance ── */}
        <div className="card">
          <div className="card-title">📊 Live Model Metrics (v2.4.0)</div>
          {MODEL_METRICS.map(m => (
            <div className="metric-progress-row" key={m.label}>
              <span style={{ color:'var(--text-sec)', minWidth:80 }}>{m.label}</span>
              <div className="metric-bar">
                <div className="metric-bar-fill" style={{ width: m.value + '%' }} />
              </div>
              <span style={{ fontWeight:800, minWidth:38, color: m.value >= m.target ? 'var(--risk-low)' : 'var(--risk-critical)' }}>
                {m.value}%
              </span>
              <span style={{ fontSize:'.72rem', color:'var(--text-sec)', minWidth:60 }}>target ≥{m.target}%</span>
            </div>
          ))}
          <div className="divider" />
          <div style={{ display:'flex', gap:'.6rem', flexWrap:'wrap' }}>
            <button className="btn btn-outline btn-sm" onClick={() => addToast('Model retraining triggered…', 'info')}>🔁 Trigger Retrain</button>
            <button className="btn btn-outline btn-sm" onClick={() => addToast('Generating model report…', 'info')}>📄 Model Report</button>
          </div>
        </div>

        {/* ── Security Settings ── */}
        <div className="card">
          <div className="card-title">🔐 Security &amp; Privacy</div>

          <div className="setting-item">
            <span className="setting-label">Multi-Factor Auth (MFA)</span>
            <Toggle checked={mfa} onChange={() => { setMfa(p=>!p); addToast('MFA setting updated', 'success') }} />
          </div>
          <div className="setting-item">
            <span className="setting-label">Notifications (Email + SMS)</span>
            <Toggle checked={notify} onChange={() => setNotify(p=>!p)} />
          </div>
          <div className="setting-item">
            <span className="setting-label">Immutable Audit Logs</span>
            <Toggle checked={audit} onChange={() => addToast('Audit logs are always enabled (compliance requirement)', 'warning')} />
          </div>
          <div className="setting-item">
            <span className="setting-label">Session Timeout</span>
            <select className="filter-sel"><option>30 minutes</option><option>1 hour</option><option>Never</option></select>
          </div>
          <div className="setting-item">
            <span className="setting-label">Data Encryption (AES-256)</span>
            <span style={{ color:'var(--risk-low)', fontWeight:700, fontSize:'.82rem' }}>✓ Active</span>
          </div>
          <div className="setting-item">
            <span className="setting-label">TLS Version</span>
            <span style={{ color:'var(--risk-low)', fontWeight:700, fontSize:'.82rem' }}>TLS 1.3 ✓</span>
          </div>
          <div className="setting-item">
            <span className="setting-label">Last Pen Test</span>
            <span style={{ fontWeight:600, fontSize:'.82rem' }}>January 2026</span>
          </div>
          <div className="divider" />
          <button className="btn btn-danger btn-sm" onClick={() => addToast('Backup created: backup_20260414.sql.gz', 'success')}>
            💾 Create Backup
          </button>
        </div>

        {/* ── RBAC ── */}
        <div className="card">
          <div className="card-title">👥 Role-Based Access Control</div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Role</th><th>Can View Risk</th><th>Can Log Session</th><th>Can Export</th><th>Admin Access</th></tr>
              </thead>
              <tbody>
                {[
                  { role:'Counsellor', view:'✅', log:'✅', export:'✅', admin:'❌' },
                  { role:'Admin / HOD', view:'✅', log:'✅', export:'✅', admin:'✅' },
                  { role:'Student',    view:'🔒 Own only', log:'❌', export:'❌', admin:'❌' },
                  { role:'IT Admin',   view:'✅', log:'❌', export:'✅', admin:'✅' },
                ].map(r => (
                  <tr key={r.role}>
                    <td><span className="tag">{r.role}</span></td>
                    <td style={{ fontSize:'.82rem' }}>{r.view}</td>
                    <td style={{ fontSize:'.82rem' }}>{r.log}</td>
                    <td style={{ fontSize:'.82rem' }}>{r.export}</td>
                    <td style={{ fontSize:'.82rem' }}>{r.admin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Audit Log ── */}
        <div className="card">
          <div className="card-title">📋 Recent Audit Log</div>
          {AUDIT_LOGS.map((log, i) => (
            <div className="audit-item" key={i}>
              <div>{log.action}</div>
              <div className="audit-time">👤 {log.user} · {log.time}</div>
            </div>
          ))}
          <button className="btn btn-outline btn-sm" style={{ marginTop:'.75rem' }}
            onClick={() => addToast('Exporting full audit log as CSV…', 'info')}>
            ⬇ Export Full Log
          </button>
        </div>
      </div>
    </>
  )
}
