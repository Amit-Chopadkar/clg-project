import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  LineChart, Line,
} from 'recharts'
import { students, DASHBOARD_KPIS, WEEKLY_ALERTS, DEPT_RISK, RISK_COLORS } from '../data/mockData'
import { useToast } from '../context/AppContext'

const RISK_ORDER = ['CRITICAL','HIGH','MEDIUM','LOW']

function RiskPie() {
  const data = RISK_ORDER.map(l => ({
    name: l, value: students.filter(s => s.riskLevel === l).length, fill: RISK_COLORS[l]
  }))
  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie data={data} dataKey="value" cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3}>
          {data.map(e => <Cell key={e.name} fill={e.fill} />)}
        </Pie>
        <Tooltip
          contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 }}
          formatter={(v, n) => [v + ' students', n]}
        />
        <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize:12 }} />
      </PieChart>
    </ResponsiveContainer>
  )
}

function AlertsTimeline() {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={WEEKLY_ALERTS} margin={{ top:5, right:5, left:-20, bottom:0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.05)" />
        <XAxis dataKey="week" tick={{ fill:'var(--text-sec)', fontSize:11 }} />
        <YAxis tick={{ fill:'var(--text-sec)', fontSize:11 }} />
        <Tooltip contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 }} />
        <Bar dataKey="alerts" fill="#6c63ff" radius={[4,4,0,0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

function DeptHeatmap() {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={DEPT_RISK} layout="vertical" margin={{ top:0, right:5, left:5, bottom:0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.05)" horizontal={false} />
        <XAxis type="number" tick={{ fill:'var(--text-sec)', fontSize:11 }} />
        <YAxis dataKey="dept" type="category" tick={{ fill:'var(--text-sec)', fontSize:11 }} width={42} />
        <Tooltip contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 }} />
        <Bar dataKey="critical" stackId="a" fill={RISK_COLORS.CRITICAL} name="Critical" />
        <Bar dataKey="high"     stackId="a" fill={RISK_COLORS.HIGH}     name="High" />
        <Bar dataKey="medium"   stackId="a" fill={RISK_COLORS.MEDIUM}   name="Medium" />
        <Bar dataKey="low"      stackId="a" fill={RISK_COLORS.LOW}      name="Low"    radius={[0,4,4,0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

function ScoreBar({ score, level }) {
  const color = RISK_COLORS[level] || '#718096'
  return (
    <div className="score-wrap">
      <div className="score-bar">
        <div className="score-fill" style={{ width: (score*100)+'%', background: color }} />
      </div>
      <span className="score-num" style={{ color }}>{(score*100).toFixed(0)}%</span>
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { addToast } = useToast()

  const [filterRisk, setFilterRisk]   = useState('all')
  const [filterDept, setFilterDept]   = useState('all')
  const [search, setSearch]           = useState('')

  const filtered = useMemo(() => {
    return students.filter(s => {
      const rOk = filterRisk === 'all' || s.riskLevel === filterRisk
      const dOk = filterDept === 'all' || s.dept === filterDept
      const sOk = !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.id.toLowerCase().includes(search.toLowerCase())
      return rOk && dOk && sOk
    })
  }, [filterRisk, filterDept, search])

  const depts = [...new Set(students.map(s=>s.dept))]

  const handleAlert = (s) => {
    addToast(`📨 Alert sent to ${s.name}'s assigned counsellor`, 'info')
  }

  return (
    <>
      {/* KPI Cards */}
      <div className="kpi-grid">
        {DASHBOARD_KPIS.map((k, i) => (
          <div className="kpi-card" key={i}>
            <div className="kpi-accent" style={{ background: k.color }} />
            <span className="kpi-icon">{k.icon}</span>
            <div className="kpi-value">{k.value}</div>
            <div className="kpi-label">{k.label}</div>
            <div className={`kpi-change ${k.up ? 'kpi-up' : 'kpi-neutral'}`}>{k.change}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="charts-grid-3">
        <div className="card chart-card">
          <div className="chart-title">Risk Distribution</div>
          <RiskPie />
        </div>
        <div className="card chart-card">
          <div className="chart-title">Weekly Alerts Generated</div>
          <AlertsTimeline />
        </div>
        <div className="card chart-card">
          <div className="chart-title">Department Risk Breakdown</div>
          <DeptHeatmap />
        </div>
      </div>

      {/* At-Risk Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">⚠️ At-Risk Students ({filtered.length})</h3>
          <div className="filters-row">
            <select className="filter-sel" value={filterRisk} onChange={e => setFilterRisk(e.target.value)}>
              <option value="all">All Levels</option>
              {RISK_ORDER.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
            <select className="filter-sel" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
              <option value="all">All Depts</option>
              {depts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <input
              className="filter-input" placeholder="🔍 Search name / ID…"
              value={search} onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Dept / Sem</th>
                <th>Risk Score</th>
                <th>Level</th>
                <th>Trend</th>
                <th>Top Factor</th>
                <th>Last Contact</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign:'center', padding:'2.5rem', color:'var(--text-sec)' }}>No students match filters</td></tr>
              ) : filtered.map(s => (
                <tr key={s.id}>
                  <td>
                    <div className="stu-cell">
                      <div className="stu-avatar" style={{ background: s.avatarColor }}>{s.initials}</div>
                      <div>
                        <div className="stu-name">{s.name}</div>
                        <div className="stu-id">{s.id}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="tag">{s.dept}</span>
                    <span style={{ color:'var(--text-sec)', marginLeft:'.4rem', fontSize:'.78rem' }}>Sem {s.sem}</span>
                  </td>
                  <td><ScoreBar score={s.riskScore} level={s.riskLevel} /></td>
                  <td><span className={`risk-pill risk-${s.riskLevel}`}>{s.riskLevel}</span></td>
                  <td>
                    <span className={
                      s.trend.startsWith('▲') ? 'trend-up' :
                      s.trend.startsWith('▼') ? 'trend-down' : 'trend-flat'
                    }>{s.trend}</span>
                  </td>
                  <td style={{ fontSize:'.78rem', color:'var(--text-sec)', maxWidth:140 }}>{s.topFactor}</td>
                  <td style={{ fontSize:'.78rem', color:'var(--text-sec)' }}>{s.lastContact}</td>
                  <td>
                    <div className="actions-cell">
                      <button className="act-btn act-view" onClick={() => navigate(`/student/${s.id}`)}>View</button>
                      <button className="act-btn act-alert" onClick={() => handleAlert(s)}>Alert</button>
                      <button className="act-btn act-log" onClick={() => navigate('/interventions')}>Log</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
