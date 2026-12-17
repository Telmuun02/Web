/**
 * useChatRoom(path) — нэг чатын өрөөний мессежүүд (вэбийн hooks/useChatRoom.js-ийн товч хувилбар)
 *   const chat = useChatRoom('/messages/entrance:34')  →  chat.messages, chat.info, chat.error, chat.send(text)
 * chat_messages хүснэгт өөрчлөгдөхөд (WebSocket) дахин татаж, уншсан гэж тэмдэглэнэ. path null бол юу ч хийхгүй
 */
import { useEffect, useState } from 'react'
import api from './api'
import { useTableChange } from './realtime'

export default function useChatRoom(path) {
  const [state, setState] = useState({ messages: [], info: null, error: '' })

  function merge(messages) {
    setState((s) => {
      const byId = new Map(s.messages.map((m) => [m.id, m]))
      messages.forEach((m) => byId.set(m.id, m))
      return { ...s, messages: [...byId.values()].sort((a, b) => a.id - b.id) }
    })
  }

  useEffect(() => {
    if (!path) return
    setState({ messages: [], info: null, error: '' })
    api.get(path)
      .then(({ messages, ...info }) => setState({ messages, info, error: '' }))
      .catch((err) => setState({ messages: [], info: null, error: err.message }))
  }, [path])

  useTableChange(path ? ['chat_messages'] : null, () => {
    api.get(path).then(({ messages }) => {
      merge(messages)
      api.post(`${path}/read`).catch(() => {})
    }).catch(() => {})
  })

  async function send(text) {
    merge([await api.post(path, { text })])
  }

  return { ...state, send }
}
