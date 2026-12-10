/**
 * Assistant({ mode }) — AI туслах (вэбийн Chat/ChatWidget-ийн утасны хувилбар): мессежүүд доороос дээш, доор ChatInput
 * mode: 'resident' → POST /api/resident/chat { text }, 'admin' → POST /api/admin/chat { text, history } (сүүлийн 10 мессеж —
 *   "тэр тоот" гэх мэт үргэлжилсэн асуулт). Хариулт бичигдэх тусам ирнэ (stream): expo/fetch-ийн res.body-г уншиж ботын
 *   мессежид залгана. Эхний хэсэг ирэх хүртэл "..." харагдана; хариулж байх үед шинэ мессеж илгээхгүй.
 * Ярианы түүх зөвхөн апп нээлттэй үед (module-ийн saved) — хуудас солиод буцахад үлдэнэ
 *
 * ask(mode, text, history, onChunk) - (дотоод) хүсэлт илгээж stream-ийг уншина, алдаа бол backend-ийн { error }-тэй Error
 */
import { useEffect, useState } from 'react'
import { FlatList, KeyboardAvoidingView, View } from 'react-native'
import { fetch } from 'expo/fetch'
import { BASE, getToken } from '../lib/api'
import { useTheme } from '../lib/theme'
import { ChatBubble, ChatInput, Notice } from './UI'

const HISTORY = 10
const greetings = {
  resident: 'Сайн байна уу! Би СӨХ Hub-ын туслах. Төлбөр, хүсэлт, зарлал, санал хураалтын талаар асуугаарай. Хүсэлт илгээх, санал өгөхөд ч тусална.',
  admin: 'Сайн байна уу! Би ажилтны туслах. Өр, төлбөр, хүсэлт, тоот, санал хураалтын талаар асуугаарай. Төлбөр бүртгэх, зарлал нийтлэхэд ч тусална.',
}
const saved = {}

async function ask(mode, text, history, onChunk) {
  const token = await getToken()
  let res
  try {
    res = await fetch(`${BASE}/${mode}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text, history }),
    })
  } catch {
    throw new Error('Сервертэй холбогдож чадсангүй')
  }
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || 'Сервертэй холбогдож чадсангүй')

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    onChunk(decoder.decode(value, { stream: true }))
  }
}

export default function Assistant({ mode }) {
  const c = useTheme()
  const [messages, setMessages] = useState(() => saved[mode] ?? [{ from: 'bot', text: greetings[mode] }])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    saved[mode] = messages.filter((m) => m.text)
  }, [messages, mode])

  async function send() {
    const t = text.trim()
    if (!t || busy) return
    const history = mode === 'admin' ? messages.slice(1).slice(-HISTORY).map(({ from, text: x }) => ({ from, text: x })) : undefined
    setText('')
    setError('')
    setBusy(true)
    setMessages((m) => [...m, { from: 'user', text: t }, { from: 'bot', text: '' }])
    try {
      await ask(mode, t, history, (chunk) => setMessages((m) => [...m.slice(0, -1), { from: 'bot', text: m[m.length - 1].text + chunk }]))
    } catch (err) {
      setMessages((m) => (m[m.length - 1].text ? m : m.slice(0, -2)))
      setText(t)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.pageBg }} behavior="padding" keyboardVerticalOffset={100}>
      <FlatList
        inverted
        data={[...messages].reverse()}
        keyExtractor={(m, i) => String(messages.length - i)}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        renderItem={({ item: m }) => <ChatBubble mine={m.from === 'user'} author={m.from === 'bot' ? 'AI туслах' : undefined} text={m.text || '...'} />}
      />
      {error ? <View style={{ paddingHorizontal: 16 }}><Notice tone="red">{error}</Notice></View> : null}
      <ChatInput value={text} onChangeText={setText} onSend={send} placeholder={busy ? 'Хариулж байна...' : 'Асуултаа бичнэ үү'} />
    </KeyboardAvoidingView>
  )
}
