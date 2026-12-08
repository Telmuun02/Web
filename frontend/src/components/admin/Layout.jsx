/**
 * Ажилтны хуудсуудын хүрээ — зүүн талд Navbar, баруун талд хуудас (Outlet), чатбот.
 * Хуудсууд useOutletContext()-оор user, onLogout, onUserChange-ийг авна.
 * LiveFlash — realtime-оор өөрчлөгдсөн хэсгийг гэрэлтүүлнэ. PaymentSound — төлбөр орж ирэхэд дуу.
 * Супер админы хуудсууд (/super) ч энэ хүрээг ашиглана — тэнд чатбот (/api/admin/chat) гарахгүй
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
