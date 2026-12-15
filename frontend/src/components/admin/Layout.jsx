/**
 * Ажилтны хуудсуудын хүрээ.
 * Ашигладаг газрууд:
 * App
 */

import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import ChatWidget from '../Chat/ChatWidget'
import LiveFlash from '../UI/LiveFlash'
import PaymentSound from './PaymentSound'
import './Layout.css'

export default function Layout({ user, onLogout, onUserChange }) {
  return (
    <div className="layout">
      <Navbar user={user} onLogout={onLogout} />
      <main className="content">
        <Outlet context={{ user, onLogout, onUserChange }} />
      </main>

      {user.level !== 'super' && <ChatWidget userId={user.id} mode="admin" />}
      {user.level !== 'super' && <PaymentSound />}
      <LiveFlash />
    </div>
  )
}
