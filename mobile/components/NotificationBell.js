import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { useTheme } from '../lib/theme'
import api from '../lib/api'
import useApi from '../lib/useApi'
import { money, monthOf, relativeDay } from '../lib/format'
import { BottomSheet, IconButton, Text } from './UI'

const requestStatus = { assigned: 'засварчин томилогдлоо', in_progress: 'ажил эхэллээ', resolved: 'шийдэгдлээ', rejected: 'татгалзлаа' }

const texts = {
  announcement: (n) => `Шинэ зарлал: ${n.title}`,
  poll: (n) => `Санал хураалт эхэллээ: ${n.title}`,
  meeting: (n) => `Хурал: ${n.title}`,
  request: (n) => `«${n.title}» хүсэлт ${requestStatus[n.detail] ?? n.detail}`,
  invoice: (n) => `${monthOf(n.title)}-р сарын нэхэмжлэл гарлаа · ${money(n.detail)}`,
  new_request: (n) => `Шинэ хүсэлт · ${n.detail ?? '—'}: ${n.title}`,
  payment: (n) => `${n.title} тоот ${money(n.detail)} төллөө`,
  signup: (n) => `Шинэ бүртгэл ${n.title} — тоотод холбоно уу`,
  comment: (n) => `«${n.title}» зарлалд сэтгэгдэл: ${n.detail}`,
  poll_comment: (n) => `«${n.title}» санал хураалтад сэтгэгдэл: ${n.detail}`,
}

export default function NotificationBell({ url, live, light }) {
  const c = useTheme()
  const { data, reload } = useApi(url, live)
  const [since, setSince] = useState(null)
  const unread = data?.unread ?? 0

  async function open() {
    setSince(data?.seen_at ?? '')
    if (!unread) return
    await api.post(`${url}/seen`).catch(() => {})
    reload()
  }

  function go(link) {
    setSince(null)
    router.push(link)
  }

  return (
    <>
      <IconButton icon="notifications-none" label="Мэдэгдэл" badge={unread} light={light} onPress={open} />
      <BottomSheet visible={since !== null} title="Мэдэгдэл" onClose={() => setSince(null)}>
        <ScrollView>
          {!data?.items.length && <Text color={c.mutedText}>Мэдэгдэл алга</Text>}
          {data?.items.map((n, i) => {
            const fresh = since && n.at > since
            return (
              <Pressable key={n.key} onPress={() => go(n.link)} accessibilityRole="button" style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.lineSoft }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: fresh ? c.yellow : c.line }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text size={14} weight={fresh ? 'black' : 'semibold'}>{texts[n.kind]?.(n) ?? n.title}</Text>
                  <Text size={12} color={c.mutedText}>{relativeDay(n.at)}</Text>
                </View>
              </Pressable>
            )
          })}
        </ScrollView>
      </BottomSheet>
    </>
  )
}
