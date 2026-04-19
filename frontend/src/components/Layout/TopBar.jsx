import { useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AppContext'

const PAGE_TITLES = {
  '/dashboard':      { title:'Risk Dashboard',        subtitle:'Real-time at-risk student monitoring' },
  '/chatbot':        { title:'AI Counselling Assistant', subtitle:'24/7 stigma-free student support' },
  '/interventions':  { title:'Intervention Log',      subtitle:'Record and track counselling sessions' },
  '/analytics':      { title:'Analytics & Reports',   subtitle:'Institutional KPIs and trend analysis' },
  '/student-portal': { title:'My Dashboard',          subtitle:'Track your academic progress' },
  '/system':         { title:'System Configuration',  subtitle:'Integrations, model settings, audit logs' },
}

export default function TopBar() {
  const { pathname } = useLocation()
  const { user }     = useAuth()

  // match prefix for /student/:id
  const key = pathname.startsWith('/student/') ? '/student/:id' : pathname
  const meta = PAGE_TITLES[key] || PAGE_TITLES[pathname] || { title: 'ASDPCS', subtitle: '' }
  const studentMeta = pathname.startsWith('/student/') ? { title:'Student Profile', subtitle:'Detailed risk analysis and counselling history' } : meta

  const now = new Date().toLocaleString('en-IN', { dateStyle:'medium', timeStyle:'short' })

  return (
    <header className="topbar">
      <div>
        <div className="topbar-title">{studentMeta.title}</div>
        <div className="topbar-meta">{studentMeta.subtitle}</div>
      </div>
      <div className="topbar-actions">
        <span className="topbar-meta" style={{ marginRight: '0.5rem' }}>{now}</span>
        <span className="badge badge-live">● Live</span>
      </div>
    </header>
  )
}
