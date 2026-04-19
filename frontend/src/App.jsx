import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider, useAuth, useToast } from './context/AppContext'
import ShaderBackground from './components/ui/shader-background'
import Login         from './pages/Login'
import Dashboard     from './pages/Dashboard'
import StudentProfile from './pages/StudentProfile'
import Chatbot       from './pages/Chatbot'
import Interventions from './pages/Interventions'
import Analytics     from './pages/Analytics'
import StudentPortal from './pages/StudentPortal'
import PredictorForm from './pages/PredictorForm'
import Register      from './pages/Register'
import HODDashboard  from './pages/HODDashboard'
import SystemConfig  from './pages/SystemConfig'
import Sidebar       from './components/Layout/Sidebar'
import TopBar        from './components/Layout/TopBar'

function ProtectedLayout() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-wrap">
        <TopBar />
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Navigate to={
              user.role === 'student' ? '/student-portal' :
              user.role === 'hod' || user.role === 'admin' ? '/hod' :
              '/dashboard'
            } replace />} />
            <Route path="/dashboard"      element={<Dashboard />} />
            <Route path="/student/:id"    element={<StudentProfile />} />
            <Route path="/chatbot"        element={<Chatbot />} />
            <Route path="/interventions"  element={<Interventions />} />
            <Route path="/analytics"      element={<Analytics />} />
            <Route path="/student-portal" element={<StudentPortal />} />
            <Route path="/predict"        element={<PredictorForm />} />
            <Route path="/hod"            element={<HODDashboard />} />
            <Route path="/system"         element={<SystemConfig />} />
            <Route path="*"              element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}

function ToastContainer() {
  const { toasts, removeToast } = useToast()
  const icons = { success:'✅', error:'❌', info:'ℹ️', warning:'⚠️' }
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          <span className="toast-icon">{icons[t.type] || 'ℹ️'}</span>
          <span className="toast-body">{t.message}</span>
          <span className="toast-close" onClick={() => removeToast(t.id)}>✕</span>
        </div>
      ))}
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <ShaderBackground />
      <BrowserRouter>
        <Routes>
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/*"        element={<ProtectedLayout />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  )
}
