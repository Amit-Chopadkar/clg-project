import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AppContext'

const NAV_ITEMS = {
  counsellor: [
    { label:'My Students',     icon:'👥', path:'/dashboard' },
    { label:'AI Chatbot',      icon:'💬', path:'/chatbot' },
    { label:'Interventions',   icon:'📋', path:'/interventions', badge: 3 },
    { label:'Risk Predictor',  icon:'🔮', path:'/predict' },
    { label:'Analytics',       icon:'📈', path:'/analytics' },
  ],
  hod: [
    { label:'HOD Dashboard',   icon:'🏛️', path:'/hod' },
    { label:'All Students',    icon:'📊', path:'/dashboard' },
    { label:'Analytics',       icon:'📈', path:'/analytics' },
    { label:'Interventions',   icon:'📋', path:'/interventions' },
    { label:'System Config',   icon:'⚙️', path:'/system' },
  ],
  admin: [
    { label:'HOD Dashboard',   icon:'🏛️', path:'/hod' },
    { label:'All Students',    icon:'📊', path:'/dashboard' },
    { label:'Analytics',       icon:'📈', path:'/analytics' },
    { label:'Interventions',   icon:'📋', path:'/interventions' },
    { label:'System Config',   icon:'⚙️', path:'/system' },
  ],
  student: [
    { label:'My Dashboard',    icon:'🎓', path:'/student-portal' },
    { label:'Self Assessment', icon:'🔮', path:'/predict' },
    { label:'AI Assistant',    icon:'💬', path:'/chatbot' },
  ],
  it_admin: [
    { label:'Overview',        icon:'📊', path:'/dashboard' },
    { label:'System Config',   icon:'⚙️', path:'/system' },
    { label:'Analytics',       icon:'📈', path:'/analytics' },
  ],
}

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate  = useNavigate()
  const { pathname } = useLocation()

  if (!user) return null
  const navItems = NAV_ITEMS[user.role] || NAV_ITEMS.counsellor

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon-sm">🎓</div>
        <span className="sidebar-brand">ASDPCS</span>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {navItems.map(item => (
          <button
            key={item.path}
            className={`nav-item${pathname === item.path || pathname.startsWith(item.path+'/') ? ' active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
            {item.badge && <span className="nav-badge">{item.badge}</span>}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">{user.initials}</div>
          <div>
            <div className="user-name">{user.name}</div>
            <div className="user-role">{user.label}</div>
          </div>
        </div>
        <button className="btn-logout" onClick={logout}>↩ Sign Out</button>
      </div>
    </aside>
  )
}
