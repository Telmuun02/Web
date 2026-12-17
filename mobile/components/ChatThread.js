/**
 * ChatThread({ chat, me, placeholder, banner }) — мессежүүдийн жагсаалт (доороос дээш) + доод талд ChatInput
 * chat — useChatRoom(); me — { type: 'user' | 'admin', id } (өөрийн мессеж баруун талд шар); banner — дээд талд (тогтоосон зарлал)
 * Нуусан (hidden) мессеж "Нуугдсан мессеж" гэж харагдана
 */
import { useState } from 'react'
import { FlatList, KeyboardAvoidingView, View } from 'react-native'
import { useTheme } from '../lib/theme'
import { ChatBubble, ChatInput, Notice, Text } from './UI'

const hhmm = (s) => s.slice(11, 16)

export default function ChatThread({ chat, me, placeholder, banner }) {
  const c = useTheme()
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  async function send() {
    const t = text.trim()
    if (!t) return
    setText('')
    setError('')
    try {
      await chat.send(t)
    } catch (err) {
      setText(t)
      setError(err.message)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.pageBg }} behavior="padding" keyboardVerticalOffset={100}>
      {banner}
      <FlatList
        inverted
        data={[...chat.messages].reverse()}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListEmptyComponent={<Text color={c.mutedText} style={{ textAlign: 'center' }}>{chat.error || 'Мессеж алга'}</Text>}
        renderItem={({ item: m }) => (
          <ChatBubble
            mine={m.sender.type === me.type && m.sender.id === me.id}
            author={m.sender.sub ? `${m.sender.name} · ${m.sender.sub}` : m.sender.name}
            text={m.hidden && m.body == null ? 'Нуугдсан мессеж' : m.body}
            time={hhmm(m.created_at)}
          />
        )}
      />
      {error ? <View style={{ paddingHorizontal: 16 }}><Notice tone="red">{error}</Notice></View> : null}
      <ChatInput value={text} onChangeText={setText} onSend={send} placeholder={placeholder} />
    </KeyboardAvoidingView>
  )
}
