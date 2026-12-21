import { lazy, useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import api from './api/client'
import { homePath } from './utils/home'
import RequireRole from './components/RequireRole'
import { clearCache } from './hooks/useApi'

const loadLayout = () => import('./components/admin/Layout')
const loadResidentLayout = () => import('./components/resident/ResidentLayout')

const Layout = lazy(loadLayout)
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const Invoices = lazy(() => import('./pages/admin/Invoices'))
const Profile = lazy(() => import('./pages/admin/Profile'))
const Requests = lazy(() => import('./pages/admin/Requests'))
const Announcements = lazy(() => import('./pages/admin/Announcements'))
const Polls = lazy(() => import('./pages/admin/Polls'))
const Units = lazy(() => import('./pages/admin/Units'))
const Reports = lazy(() => import('./pages/admin/Reports'))
const Settings = lazy(() => import('./pages/admin/Settings'))
const AdminChat = lazy(() => import('./pages/admin/Chat'))
const AdminMeeting = lazy(() => import('./pages/admin/Meeting'))
const AdminRecording = lazy(() => import('./pages/admin/Recording'))

const SuperDashboard = lazy(() => import('./pages/super/Dashboard'))
const SuperAdmins = lazy(() => import('./pages/super/Admins'))
const SuperAudit = lazy(() => import('./pages/super/Audit'))
const SuperLogs = lazy(() => import('./pages/super/Logs'))
const SuperProfile = lazy(() => import('./pages/super/Profile'))

const ResidentLayout = lazy(loadResidentLayout)
const Home = lazy(() => import('./pages/resident/Home'))
const ResidentPay = lazy(() => import('./pages/resident/Pay'))
const ResidentRequests = lazy(() => import('./pages/resident/Requests'))
const ResidentMeeting = lazy(() => import('./pages/resident/Meeting'))
const ResidentNews = lazy(() => import('./pages/resident/News'))
const ResidentCameras = lazy(() => import('./pages/resident/Cameras'))
const ResidentProfile = lazy(() => import('./pages/resident/Profile'))
const ResidentChat = lazy(() => import('./pages/resident/Chat'))
const ResidentRoom = lazy(() => import('./pages/resident/Room'))
const ResidentTransparency = lazy(() => import('./pages/resident/Transparency'))

const Login = lazy(() => import('./pages/Login'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Landing = lazy(() => import('./pages/Landing'))

const path = window.location.pathname
if (/^\/(admin|super)(\/|$)/.test(path)) loadLayout()
else if (!/^\/(login|register|forgot-password)/.test(path)) loadResidentLayout()

function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    api.get('/auth/me')
      .then(setUser)
      .catch(() => {})
      .finally(() => setChecking(false))
  }, [])

  function login(me) {
    clearCache()
    setUser(me)
  }

  if (checking) return null

  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login onLogin={login} />} />
        <Route path="/forgot-password" element={<ForgotPassword mode="reset" onLogin={login} />} />
        <Route path="/register" element={<ForgotPassword mode="register" onLogin={login} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  async function logout() {
    try {
      await api.post('/auth/logout')
    } finally {
      clearCache()
      setUser(null)
    }
  }

  return (
    <Routes>
      <Route path="/forgot-password" element={<ForgotPassword mode="reset" onLogin={login} />} />
      <Route path="/login" element={<Navigate to={homePath(user)} replace />} />

      <Route path="admin" element={<RequireRole user={user} role="admin" level="admin" />}>
        <Route element={<Layout user={user} onLogout={logout} onUserChange={setUser} />}>
          <Route index element={<Dashboard />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="requests" element={<Requests />} />
          <Route path="announcements" element={<Announcements />} />
          <Route path="polls" element={<Polls />} />
          <Route path="meeting" element={<AdminMeeting />} />
          <Route path="meeting/recordings/:id" element={<AdminRecording />} />
          <Route path="units" element={<Units />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
          <Route path="profile" element={<Profile />} />
          <Route path="chat" element={<AdminChat />} />
        </Route>
      </Route>

      <Route path="super" element={<RequireRole user={user} role="admin" level="super" />}>
        <Route element={<Layout user={user} onLogout={logout} onUserChange={setUser} />}>
          <Route index element={<SuperDashboard />} />
          <Route path="staff" element={<SuperAdmins />} />
          <Route path="audit" element={<SuperAudit />} />
          <Route path="logs" element={<SuperLogs />} />
          <Route path="profile" element={<SuperProfile />} />
        </Route>
      </Route>

      <Route element={<RequireRole user={user} role="user" />}>
        <Route element={<ResidentLayout user={user} onLogout={logout} onUserChange={setUser} />}>
          <Route index element={<Home />} />
          <Route path="pay" element={<ResidentPay />} />
          <Route path="transparency" element={<ResidentTransparency />} />
          <Route path="requests" element={<ResidentRequests />} />
          <Route path="meeting" element={<ResidentMeeting />} />
          <Route path="meeting/recordings/:id" element={<AdminRecording side="resident" />} />
          <Route path="news" element={<ResidentNews />} />
          <Route path="cameras" element={<ResidentCameras />} />
          <Route path="profile" element={<ResidentProfile />} />
          <Route path="chat" element={<ResidentChat />} />
          <Route path="room" element={<ResidentRoom />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
