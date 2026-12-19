/**
 * Оршин суугчийн хуудсуудын хүрээ.
 * Ашигладаг газрууд:
 * App
 */

import { Outlet } from 'react-router-dom'
import ResidentHeader from './ResidentHeader'
import ChatWidget from '../Chat/ChatWidget'
import LiveFlash from '../UI/LiveFlash'
import Snow from '../UI/Snow'
import Santa from '../UI/Santa'
import './ResidentLayout.css'

export default function ResidentLayout({ user, onLogout, onUserChange }) {
  return (
    <div className="resident">
      <Snow />
      <Santa />
      <ResidentHeader user={user} />
      <main className="resident-main">
        <Outlet context={{ user, onLogout, onUserChange }} />
      </main>

      <ChatWidget userId={user.id} mode="resident" />
      <LiveFlash />
    </div>
  )
}
