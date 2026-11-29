/**
 * MeetingChat — хурлын чат. ChatThread-ийг дахин ашиглана; мессежүүд WebSocket-оор ирж, chat_messages-д хадгалагдана (meeting.js).
 * Props: messages (хуучнаас шинэ рүү), me ({ type, id }), onSend(body)
 */

import ChatThread from '../Chat/ChatThread'
import './Meeting.css'

export default function MeetingChat({ messages, me, onSend }) {
  const chat = { messages, send: onSend, loading: false, error: '', hasOlder: false }

  return (
    <aside className="call-chat" aria-label="Хурлын чат">
      <h2 className="call-chat-title">Шууд чат</h2>
      <ChatThread chat={chat} me={me ?? {}} adminSide={me?.type === 'admin'} placeholder="Хуралд мессеж бичих..." />
    </aside>
  )
}
