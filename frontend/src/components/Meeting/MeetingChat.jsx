/**
 * Хурлын чат.
 * Ашигладаг газрууд:
 * components/Meeting/CallScreen
 */

import ChatThread from '../Chat/ChatThread'
import { t } from '../../i18n'
import './Meeting.css'

export default function MeetingChat({ messages, me, onSend }) {
  const chat = { messages, send: onSend, loading: false, error: '', hasOlder: false }

  return (
    <div className="call-chat">
      <ChatThread chat={chat} me={me ?? {}} adminSide={me?.type === 'admin'} placeholder={t('Хурлын чатад бичих…')} />
    </div>
  )
}
