import { createContext, useContext, useState, useCallback } from 'react'

// ── Auth Context ──────────────────────────────────────────────
const AuthContext = createContext(null)

const ROLE_CONFIG = {
  counsellor: {
    label: 'Counsellor',
    name:  'Dr. Sarah Mehta',
    email: 'sarah@college.edu',
    nav: ['dashboard','student-profile','chatbot','interventions'],
  },
  hod: {
    label: 'HOD / Admin',
    name:  'Dr. Rajesh Kumar',
    email: 'hod@college.edu',
    nav: ['hod','dashboard','analytics','interventions'],
  },
  admin: {
    label: 'HOD / Admin',
    name:  'Dr. Rajesh Kumar',
    email: 'hod@college.edu',
    nav: ['hod','dashboard','analytics','interventions'],
  },
  student: {
    label: 'Student',
    name:  'Priya Sharma',
    email: 'stu0001@college.edu',
    student_id: 'STU0001',
    nav: ['student-portal','chatbot','predict'],
  },
  it_admin: {
    label: 'IT Admin',
    name:  'Suresh Pillai',
    email: 'admin@college.edu',
    nav: ['dashboard','system'],
  },
}

// ── Toast Context ─────────────────────────────────────────────
const ToastContext = createContext(null)

export function AppProvider({ children }) {
  const [user, setUser]     = useState(null)
  const [toasts, setToasts] = useState([])

  const login = useCallback((role, email) => {
    const cfg = ROLE_CONFIG[role] || ROLE_CONFIG.counsellor
    setUser({
      role, email: email || cfg.email,
      ...cfg,
      initials: cfg.name.split(' ').map(w=>w[0]).join('').slice(0,2),
      id: cfg.student_id || `USR_${Date.now()}`,
    })
  }, [])

  const logout = useCallback(() => setUser(null), [])

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
  }, [])

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
        {children}
      </ToastContext.Provider>
    </AuthContext.Provider>
  )
}

export const useAuth  = () => useContext(AuthContext)
export const useToast = () => useContext(ToastContext)
