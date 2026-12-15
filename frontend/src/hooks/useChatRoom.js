/**
 * Нэг чат өрөөний мессежүүдийг татаж, илгээнэ.
 * Ашигладаг газрууд:
 * pages/admin/Chat
 * pages/resident/Chat
 */

import { useState } from 'react'
import api from '../api/client'
import useApi from './useApi'


export default function useChatRoom(room) {
  const [limit, setLimit] = useState(50)
  const url = room ? `/messages/${encodeURIComponent(room)}` : null
  const { data, error, reload } = useApi(url, { limit }, { live: ['chat_messages'] })
  const info = data?.room === room ? data : null
  const messages = info?.messages ?? []

  async function send(text) {
    await api.post(url, { text })
    reload()
  }

  return {
    messages,
    info,
    error,
    send,
    loading: !info && !error,
    hasOlder: messages.length >= limit,
    loadOlder: () => setLimit(limit + 50),
  }
}
