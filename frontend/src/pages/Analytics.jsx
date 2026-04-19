import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell,
} from 'recharts'
import {
  ANALYTICS_KPIS, DROPOUT_TREND, OUTCOME_DATA,
  RISK_FACTOR_FREQ, MODEL_PERFORMANCE,
} from '../data/mockData'
import { useToast } from '../context/AppContext'

const TT = { contentStyle:{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 } }

export default function Analytics() {
  const { addToast } = useToast()

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">Analytics &amp; Reports</div>
          <div className="page-subtitle">Semester-level dropout trends, model performance &amp; intervention outcomes</div>
        </div>
        <div className="header-actions">
          <select className="filter-sel">
            <option>Sem 1 2025–26</option>
            <option>Sem 2 2024–25</option>
            <option>Sem 1 2024–25</option>
          </select>
          <button className="btn btn-outline" onClick={() => addToast('Report exported as PDF', 'success')}>⬇ Export PDF</button>
          <button className="btn btn-outline" onClick={() => addToast('Report exported as CSV', 'success')}>⬇ Export CSV</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="kpi-grid">
        {ANALYTICS_KPIS.map((k,i) => (
          <div className="kpi-card" key={i}>
            <div className="kpi-accent" style={{ background:k.color }} />
            <span className="kpi-icon">{k.icon}</span>
            <div className="kpi-value">{k.value}</div>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-change kpi-down">{k.change}</div>
          </div>
        ))}
      </div>

      {/* Row 1 */}
      <div className="charts-grid-2">
        {/* Dropout Trend */}
        <div className="card chart-card">
          <div className="chart-title">📉 Dropout Rate Trend (5 Semesters)</div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={DROPOUT_TREND} margin={{ top:5, right:10, left:-15, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.05)" />
              <XAxis dataKey="sem" tick={{ fill:'var(--text-sec)', fontSize:11 }} />
              <YAxis tick={{ fill:'var(--text-sec)', fontSize:11 }} unit="%" domain={[3,10]} />
              <Tooltip {...TT} formatter={v => [`${v}%`]} />
              <Legend wrapperStyle={{ fontSize:12 }} />
              <Line type="monotone" dataKey="rate"      name="Actual Rate"    stroke="#e53e3e" strokeWidth={2} dot={{ r:4 }} connectNulls />
              <Line type="monotone" dataKey="predicted" name="AI Prediction"  stroke="#6c63ff" strokeWidth={2} dot={{ r:4 }} strokeDasharray="6 3" connectNulls />
            </LineChart>
          </ResponsiveContainer>
          <p style={{ fontSize:'.75rem', color:'var(--text-sec)', marginTop:'.5rem' }}>
            AI prediction for S2 2025: <strong>4.8%</strong> — a potential <strong>17% improvement</strong> vs baseline.
          </p>
        </div>

        {/* Outcome Pie */}
        <div className="card chart-card">
          <div className="chart-title">🎯 Intervention Outcomes</div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={OUTCOME_DATA} dataKey="value" cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={4} label={({ name, value }) => `${value}%`} labelLine={false}>
                {OUTCOME_DATA.map((e,i) => <Cell key={i} fill={e.fill} />)}
              </Pie>
              <Tooltip {...TT} formatter={(v,n) => [`${v}%`, n]} />
              <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize:12 }} />
            </PieChart>
          </ResponsiveContainer>
          <p style={{ fontSize:'.75rem', color:'var(--text-sec)', marginTop:'.5rem' }}>
            <strong>82%</strong> of counselled students retained or improving this semester.
          </p>
        </div>
      </div>

      {/* Row 2 */}
      <div className="charts-grid-2">
        {/* Risk Factor Frequency */}
        <div className="card chart-card">
          <div className="chart-title">🔍 Top Risk Factors (Frequency)</div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={RISK_FACTOR_FREQ} layout="vertical" margin={{ top:0, right:10, left:30, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.05)" horizontal={false} />
              <XAxis type="number" tick={{ fill:'var(--text-sec)', fontSize:11 }} />
              <YAxis dataKey="factor" type="category" tick={{ fill:'var(--text-sec)', fontSize:10 }} width={110} />
              <Tooltip {...TT} />
              <Bar dataKey="count" fill="#6c63ff" radius={[0,4,4,0]} name="Students Affected" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Model Performance */}
        <div className="card chart-card">
          <div className="chart-title">🤖 Model Performance Over Time</div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={MODEL_PERFORMANCE} margin={{ top:5, right:10, left:-15, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.05)" />
              <XAxis dataKey="sem" tick={{ fill:'var(--text-sec)', fontSize:11 }} />
              <YAxis tick={{ fill:'var(--text-sec)', fontSize:11 }} domain={[0.7,1.0]} tickFormatter={v=>`${(v*100).toFixed(0)}%`} />
              <Tooltip {...TT} formatter={v=>`${(v*100).toFixed(1)}%`} />
              <Legend wrapperStyle={{ fontSize:12 }} />
              <Line type="monotone" dataKey="precision" name="Precision" stroke="#6c63ff" strokeWidth={2} dot={{ r:3 }} />
              <Line type="monotone" dataKey="recall"    name="Recall"    stroke="#00d4aa" strokeWidth={2} dot={{ r:3 }} />
              <Line type="monotone" dataKey="auc"       name="AUC-ROC"   stroke="#f59e0b" strokeWidth={2} dot={{ r:3 }} strokeDasharray="5 2" />
            </LineChart>
          </ResponsiveContainer>
          <p style={{ fontSize:'.75rem', color:'var(--text-sec)', marginTop:'.5rem' }}>
            Current model (v2.4.0): Precision <strong>89%</strong> · Recall <strong>84%</strong> · AUC <strong>0.92</strong>
          </p>
        </div>
      </div>

      {/* Fairness metrics note */}
      <div className="card" style={{ marginTop:'.2rem' }}>
        <div className="card-header">
          <h3 className="card-title">⚖️ Fairness & Bias Monitoring</h3>
          <span className="badge badge-online">✓ No Bias Detected</span>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:'1rem' }}>
          {[
            { metric:'Gender Parity (TPR diff)',   value:'3.2%',  threshold:'< 5%', ok:true },
            { metric:'SES Category (FPR diff)',     value:'4.1%',  threshold:'< 5%', ok:true },
            { metric:'First-Gen Learner (TPR diff)',value:'2.8%',  threshold:'< 5%', ok:true },
            { metric:'Rural/Urban (FPR diff)',      value:'3.6%',  threshold:'< 5%', ok:true },
            { metric:'Calibration Error',           value:'2.4%',  threshold:'< 5%', ok:true },
            { metric:'Demographic Parity (KS-test)',value:'p=0.18',threshold:'p > 0.05', ok:true },
          ].map(m => (
            <div key={m.metric} style={{
              background:'var(--bg-700)', borderRadius:'var(--radius-sm)', padding:'1rem',
              border:`1px solid ${m.ok ? 'rgba(56,161,105,.2)' : 'rgba(229,62,62,.3)'}`,
            }}>
              <div style={{ fontSize:'.75rem', color:'var(--text-sec)', marginBottom:'.35rem' }}>{m.metric}</div>
              <div style={{ fontSize:'1.25rem', fontWeight:800, color: m.ok ? 'var(--risk-low)' : 'var(--risk-critical)' }}>{m.value}</div>
              <div style={{ fontSize:'.7rem', color:'var(--text-sec)', marginTop:'.2rem' }}>Threshold: {m.threshold}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
