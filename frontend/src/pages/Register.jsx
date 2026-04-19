import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useToast } from '../context/AppContext'
import { BorderRotate } from '../components/ui/animated-gradient-border'

const DEPARTMENTS = [
  'Computer Science (CSE)',
  'Electronics (ECE)',
  'Mechanical (MECH)',
  'Civil Engineering',
  'Information Technology',
  'Electrical (EE)',
  'Other',
]

export default function Register() {
  const navigate = useNavigate()
  const { addToast } = useToast()
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    studentId: '', department: '', phone: '', role: 'student',
  })

  const handleChange = (e) => setFormData(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleStep1 = (e) => {
    e.preventDefault()
    if (!formData.name || !formData.email || !formData.password) {
      addToast('Please fill all required fields', 'error'); return
    }
    if (formData.password.length < 6) {
      addToast('Password must be at least 6 characters', 'error'); return
    }
    if (formData.password !== formData.confirmPassword) {
      addToast('Passwords do not match', 'error'); return
    }
    setStep(2)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.studentId.trim()) {
      addToast('Please enter your Student / Enrollment ID', 'error'); return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: 'student',
          student_id: formData.studentId,
          department: formData.department,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        addToast(`Account created! Your Student ID: ${data.student_id}. Please login.`, 'success')
        navigate('/login')
      } else {
        addToast(data.detail || 'Registration failed', 'error')
      }
    } catch {
      addToast('Server unreachable. Please try again.', 'error')
    }
    setLoading(false)
  }

  return (
    <div className="login-page">

      <BorderRotate
        animationSpeed={6}
        borderRadius={22}
        borderWidth={2}
        gradientColors={{ primary: '#1a0a5e', secondary: '#6c63ff', accent: '#c084fc' }}
        backgroundColor="rgba(10, 12, 30, 0.0)"
        style={{ maxWidth: '480px', width: '100%' }}
      >
        <div className="login-card" style={{ border: 'none', borderRadius: '20px', margin: 0, maxWidth: '100%' }}>
        <div className="login-logo">
          <div className="logo-icon-lg">📝</div>
          <div>
            <div className="login-app-name">Student Registration</div>
            <div className="login-tagline">Join ASDPCS — AI Student Dropout Prediction & Counselling System</div>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center', justifyContent: 'center', marginBottom: '1.2rem' }}>
          {[1, 2].map(s => (
            <div key={s} style={{ display: 'flex', gap: '.35rem', alignItems: 'center' }}>
              <div style={{
                width: '24px', height: '24px', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '.7rem', fontWeight: 700,
                background: step >= s ? 'var(--accent)' : 'var(--bg-700)',
                color: step >= s ? '#fff' : 'var(--text-sec)',
                transition: 'all .3s',
              }}>{s}</div>
              <span style={{ fontSize: '.72rem', color: step >= s ? 'var(--text-prim)' : 'var(--text-sec)', fontWeight: step === s ? 700 : 400 }}>
                {s === 1 ? 'Account' : 'Academic'}
              </span>
              {s < 2 && <div style={{ width: '40px', height: '2px', background: step > s ? 'var(--accent)' : 'var(--bg-700)', borderRadius: '1px' }} />}
            </div>
          ))}
        </div>

        {/* Step 1: Account Info */}
        {step === 1 && (
          <form className="login-form" onSubmit={handleStep1}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input type="text" name="name" className="form-input" required
                placeholder="e.g. Priya Sharma" value={formData.name} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label className="form-label">Email *</label>
              <input type="email" name="email" className="form-input" required
                placeholder="you@college.edu" value={formData.email} onChange={handleChange} />
              <div style={{ fontSize: '.7rem', color: 'var(--text-sec)', marginTop: '.25rem' }}>
                Use your college email if available (e.g. @college.edu)
              </div>
            </div>

            <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.8rem' }}>
              <div>
                <label className="form-label">Password *</label>
                <input type="password" name="password" className="form-input" required
                  placeholder="Min 6 characters" value={formData.password} onChange={handleChange} />
              </div>
              <div>
                <label className="form-label">Confirm Password *</label>
                <input type="password" name="confirmPassword" className="form-input" required
                  placeholder="Re-enter password" value={formData.confirmPassword} onChange={handleChange} />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full" style={{ marginTop: '.5rem' }}>
              Next Step →
            </button>

            <p className="login-hint" style={{ marginTop: '.8rem' }}>
              Already have an account? <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>Sign In here</Link>
            </p>
          </form>
        )}

        {/* Step 2: Academic Info */}
        {step === 2 && (
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Student / Enrollment ID *</label>
              <input type="text" name="studentId" className="form-input" required
                placeholder="e.g. STU12345" value={formData.studentId} onChange={handleChange} />
              <div style={{ fontSize: '.7rem', color: 'var(--text-sec)', marginTop: '.25rem' }}>
                Your official enrollment ID from college. If you don't have one, we'll generate one.
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Department</label>
              <select name="department" className="form-input" value={formData.department} onChange={handleChange}>
                <option value="">Select your department</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number (optional)</label>
              <input type="tel" name="phone" className="form-input"
                placeholder="+91 98765 43210" value={formData.phone} onChange={handleChange} />
            </div>

            <div style={{
              padding: '.7rem', borderRadius: '8px', marginBottom: '.5rem',
              background: 'rgba(56,161,105,.08)', border: '1px solid rgba(56,161,105,.2)',
              fontSize: '.78rem', color: 'var(--text-sec)', lineHeight: 1.5,
            }}>
              ✅ After registration you will be:<br/>
              • Auto-assigned a counsellor<br/>
              • Given access to the AI assistant<br/>
              • Able to take the self-assessment
            </div>

            <div style={{ display: 'flex', gap: '.5rem' }}>
              <button type="button" className="btn" onClick={() => setStep(1)}
                style={{ background: 'var(--bg-700)', border: '1px solid var(--border)' }}>
                ← Back
              </button>
              <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                {loading ? <>
                  <span className="load-spinner" style={{width:16,height:16,borderWidth:2}} /> Creating Account…
                </> : 'Create My Account ✅'}
              </button>
            </div>

            <p className="login-hint" style={{ marginTop: '.8rem' }}>
              Already have an account? <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>Sign In here</Link>
            </p>
          </form>
        )}
      </div>
      </BorderRotate>
    </div>
  )
}
