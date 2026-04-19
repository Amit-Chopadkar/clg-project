import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth, useToast } from '../context/AppContext'
import { BorderRotate } from '../components/ui/animated-gradient-border'

const ROLES = [
  { value:'hod',        label:'🏛️  HOD / Admin',    desc:'Manage counsellors & assign students' },
  { value:'counsellor', label:'🧑‍⚕️  Counsellor',   desc:'View assigned students & log sessions' },
  { value:'student',    label:'🎓  Student',          desc:'My progress & AI support' },
  { value:'it_admin',   label:'🔧  IT Admin',         desc:'System config & integrations' },
]

export default function Login() {
  const { login }   = useAuth()
  const { addToast } = useToast()
  const navigate    = useNavigate()
  const [role, setRole]   = useState('student')
  const [email, setEmail] = useState('demo@college.edu')
  const [pass, setPass]   = useState('demo1234')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !pass) { addToast('Please fill in all fields', 'error'); return }
    setLoading(true)
    await new Promise(r => setTimeout(r, 900))   // simulate API
    login(role, email)
    addToast(`Welcome! Signed in as ${ROLES.find(r2=>r2.value===role)?.label.replace(/^\S+\s+/,'')}`, 'success')
    if (role === 'student') navigate('/student-portal')
    else if (role === 'hod' || role === 'admin') navigate('/hod')
    else navigate('/dashboard')
    setLoading(false)
  }

  const selected = ROLES.find(r2 => r2.value === role)

  return (
    <div className="login-page">

      <BorderRotate
        animationSpeed={6}
        borderRadius={22}
        borderWidth={2}
        gradientColors={{ primary: '#1a0a5e', secondary: '#6c63ff', accent: '#c084fc' }}
        backgroundColor="rgba(10, 12, 30, 0.0)"
        style={{ maxWidth: '430px', width: '100%' }}
      >
        <div className="login-card" style={{ border: 'none', borderRadius: '20px', margin: 0 }}>
        {/* Logo */}
        <div className="login-logo">
          <div className="logo-icon-lg">🎓</div>
          <div>
            <div className="login-app-name">ASDPCS</div>
            <div className="login-tagline">AI Student Dropout Prediction &amp; Counselling System</div>
          </div>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {/* Role cards */}
          <div className="form-group">
            <label className="form-label">Select Your Role</label>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'.55rem', marginTop:'.2rem' }}>
              {ROLES.map(r2 => (
                <div
                  key={r2.value}
                  onClick={() => setRole(r2.value)}
                  style={{
                    padding:'.65rem .8rem', borderRadius:'8px', cursor:'pointer',
                    border: `1px solid ${role===r2.value ? 'var(--accent)' : 'var(--border)'}`,
                    background: role===r2.value ? 'rgba(108,99,255,.14)' : 'var(--bg-input)',
                    transition:'var(--t)',
                  }}
                >
                  <div style={{ fontSize:'.84rem', fontWeight:600 }}>{r2.label}</div>
                  <div style={{ fontSize:'.7rem', color:'var(--text-sec)', marginTop:'2px' }}>{r2.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="login-divider"><span>Sign in as {selected?.label}</span></div>

          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email" className="form-input" value={email}
              onChange={e => setEmail(e.target.value)} placeholder="you@college.edu"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password" className="form-input" value={pass}
              onChange={e => setPass(e.target.value)} placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? <><span className="load-spinner" style={{width:16,height:16,borderWidth:2}} /> Signing in…</> : 'Sign In →'}
          </button>

          <p className="login-hint" style={{ marginTop: '1rem' }}>
            Don't have an account? <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>Student Sign Up</Link>
          </p>
        </form>
      </div>
      </BorderRotate>
    </div>
  )
}
