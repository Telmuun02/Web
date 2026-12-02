/**
 * MeetingChat — хурлын чат (CallScreen-ий баруун самбарын "Чат" таб). ChatThread-ийг дахин ашиглана; мессежүүд WebSocket-оор ирж,
 * chat_messages-д хадгалагдана (meeting.js).
 * Props: messages (хуучнаас шинэ рүү), me ({ type, id }), onSend(body)
 */

import ChatThread from '../Chat/ChatThread'
import './Meeting.css'

export default function MeetingChat({ messages, me, onSend }) {
  const chat = { messages, send: onSend, loading: false, error: '', hasOlder: false }

  return (
    <div className="call-chat">
      <ChatThread chat={chat} me={me ?? {}} adminSide={me?.type === 'admin'} placeholder="Хурлын чатад бичих…" />
    </div>
  )
}
