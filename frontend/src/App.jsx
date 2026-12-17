/**
 * Бүх замууд (routes) ба нэвтэрсэн хэрэглэгч.
 * Эхлэхэд GET /api/auth/me — нэвтэрсэн эсэхийг шалгана.
 * Нэвтрээгүй: / (Landing), /login, /forgot-password, /register.
 * Ажилтан: /admin/... (Layout + RequireRole role="admin").
 * Оршин суугч: /... (ResidentLayout + RequireRole).
 * admin болон resident хуудсууд тус тусдаа өөр хуудас, layout-тай.
 * logout() - POST /api/auth/logout, хэрэглэгчийг цэвэрлэнэ
 * Хуудсууд lazy() — хэрэглэгч тухайн хуудсыг нээх үед л JS нь татагдана (3D өрөө, хурал, чат зэрэг том хуудас
 * эхний ачаалалд орохгүй). page() — Suspense-д ороож, layout (цэс) хэвээр, зөвхөн контент хэсэг ачаалж харагдана.
 */

import { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import api from './api/client'
import { homePath } from './utils/home'
import RequireRole from './components/RequireRole'

import Layout from './components/admin/Layout'
import ResidentLayout from './components/resident/ResidentLayout'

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

const Home = lazy(() => import('./pages/resident/Home'))
const ResidentPay = lazy(() => import('./pages/resident/Pay'))
const ResidentRequests = lazy(() => import('./pages/resident/Requests'))
const ResidentMeeting = lazy(() => import('./pages/resident/Meeting'))
const ResidentNews = lazy(() => import('./pages/resident/News'))
const ResidentCameras = lazy(() => import('./pages/resident/Cameras'))
const ResidentProfile = lazy(() => import('./pages/resident/Profile'))
const ResidentChat = lazy(() => import('./pages/resident/Chat'))
const ResidentRoom = lazy(() => import('./pages/resident/Room'))

const Login = lazy(() => import('./pages/Login'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Landing = lazy(() => import('./pages/Landing'))

function PageLoading() {
  return <div className="page-loading" role="status" aria-label="Ачаалж байна" />
}

const page = (element) => <Suspense fallback={<PageLoading />}>{element}</Suspense>

function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    api.get('/auth/me')
      .then((me) => setUser(me))
      .catch(() => setUser(null))
      .finally(() => setChecking(false))
  }, [])

  if (checking) return null

  if (!user) {
    return (
      <Routes>
        <Route path="/" element={page(<Landing />)} />
        <Route path="/login" element={page(<Login onLogin={setUser} />)} />
        <Route path="/forgot-password" element={page(<ForgotPassword mode="reset" onLogin={setUser} />)} />
        <Route path="/register" element={page(<ForgotPassword mode="register" onLogin={setUser} />)} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  async function logout() {
    try {
      await api.post('/auth/logout')
    } finally {
      setUser(null)
    }
  }

  return (
    <Routes>

      <Route path="/forgot-password" element={page(<ForgotPassword mode="reset" onLogin={setUser} />)} />
      <Route path="/login" element={<Navigate to={homePath(user)} replace />} />

      <Route path="admin" element={<RequireRole user={user} role="admin" />}>
        <Route element={<Layout user={user} onLogout={logout} onUserChange={setUser} />}>
          <Route index element={page(<Dashboard />)} />
          <Route path="invoices" element={page(<Invoices />)} />
          <Route path="invoices/settings" element={page(<Settings />)} />
          <Route path="requests" element={page(<Requests />)} />
          <Route path="announcements" element={page(<Announcements />)} />
          <Route path="polls" element={page(<Polls />)} />
          <Route path="meeting" element={page(<AdminMeeting />)} />
          <Route path="meeting/recordings/:id" element={page(<AdminRecording />)} />
          <Route path="units" element={page(<Units />)} />
          <Route path="reports" element={page(<Reports />)} />
          <Route path="settings" element={page(<Settings />)} />
          <Route path="profile" element={page(<Profile />)} />
          <Route path="chat" element={page(<AdminChat />)} />
        </Route>
      </Route>

      <Route element={<RequireRole user={user} role="user" />}>
        <Route element={<ResidentLayout user={user} onLogout={logout} onUserChange={setUser} />}>
          <Route index element={page(<Home />)} />
          <Route path="pay" element={page(<ResidentPay />)} />
          <Route path="requests" element={page(<ResidentRequests />)} />
          <Route path="meeting" element={page(<ResidentMeeting />)} />
          <Route path="meeting/recordings/:id" element={page(<AdminRecording side="resident" />)} />
          <Route path="news" element={page(<ResidentNews />)} />
          <Route path="cameras" element={page(<ResidentCameras />)} />
          <Route path="profile" element={page(<ResidentProfile />)} />
          <Route path="chat" element={page(<ResidentChat />)} />
          <Route path="room" element={page(<ResidentRoom />)} />
        </Route>
      </Route>

      <Route path="*" element={page(<NotFound />)} />
    </Routes>
  )
}

export default App
