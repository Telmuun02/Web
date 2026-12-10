/**
 * LiveRoom({ host }) — шууд хурлын дэлгэц (дизайны MeetingRoom): бараан дэвсгэр, дээр гарчиг + "Шууд · mm:ss" + оролцогчийн тоо,
 * хэлэлцэх асуудал (оршин суугчид, GET /api/resident/meeting), том хэсэгт хөтлөгч (камертай бол дүрс), доор оролцогчид 3 баганаар
 * (өөрөө — шар хүрээтэй, 5-аас олон бол "+N"), доод талд товчнууд: Мик, Камер (зөвхөн host), Чанар (зөвхөн оршин суугч — Авто → 360p → 180p), Чат, Гарах.
 * Чат — BottomSheet дотор ChatThread. Нэгдэхээс өмнө: хурал явагдаж байвал "Нэгдэх" (host-д гарчиг бичээд "Хурал нээх").
 * useCall (lib/useCall.js) — react-native-webrtc тул Expo Go дээр ажиллахгүй, development build хэрэгтэй.
 *
 * Tile({ name, sub, mic, stream, video, self }) - оролцогчийн жижиг хэсэг: дүрс эсвэл нэрийн эхний үсэг, доор нэр · тоот
 * Control({ icon, label, on, danger, onPress }) - доод товч (72 өндөр)
 */
import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { RTCView } from 'react-native-webrtc'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'
import useApi from '../lib/useApi'
import useCall from '../lib/useCall'
import ChatThread from './ChatThread'
import { BottomSheet, Button, Notice, Text, TextField } from './UI'

const QUALITY = { f: 'Авто', h: '360p', q: '180p' }
const NEXT = { f: 'h', h: 'q', q: 'f' }
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

function Tile({ name, sub, mic, stream, video, self }) {
  const c = useTheme()
  return (
    <View style={{ flexBasis: '31%', flexGrow: 1, height: 104, borderRadius: 16, overflow: 'hidden', backgroundColor: c.callTile, alignItems: 'center', justifyContent: 'center', borderWidth: self ? 2 : 0, borderColor: c.yellow }}>
      {video && stream ? (
        <RTCView streamURL={stream.toURL()} objectFit="cover" mirror={self} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      ) : (
        <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: self ? c.navy : c.yellow, alignItems: 'center', justifyContent: 'center' }}>
          <Text size={20} weight="black" color={self ? c.yellow : c.navy}>{name?.[0] ?? '?'}</Text>
        </View>
      )}
      <View style={{ position: 'absolute', left: 6, right: 6, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {!mic && <MaterialIcons name="mic-off" size={14} color={c.callText} />}
        <Text size={12} weight="bold" color={c.callText} numberOfLines={1} style={{ flex: 1 }}>{sub ? `${name} · ${sub}` : name}</Text>
      </View>
    </View>
  )
}

function Control({ icon, label, on, danger, onPress }) {
  const c = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={on === undefined ? undefined : { selected: on }}
      style={{ flex: 1, height: 72, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: danger ? c.hangup : on ? c.yellow : c.glass }}
    >
      <MaterialIcons name={icon} size={24} color={on && !danger ? c.navy : c.callText} />
      <Text size={12} weight="bold" color={on && !danger ? c.navy : c.callText} style={{ textAlign: 'center' }}>{label}</Text>
    </Pressable>
  )
}

export default function LiveRoom({ host }) {
  const c = useTheme()
  const { top, bottom } = useSafeAreaInsets()
  const { user } = useAuth()
  const call = useCall(host)
  const meeting = useApi(host ? null : '/resident/meeting').data?.meeting
  const [topic, setTopic] = useState('Ээлжит хурал')
  const [chat, setChat] = useState(false)
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (!call.joined) return setSeconds(0)
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [call.joined])

  function leave() {
    call.leave()
    router.back()
  }

  const page = { flex: 1, backgroundColor: c.callBg, paddingTop: top + 14, paddingHorizontal: 12, paddingBottom: bottom + 12, gap: 10 }

  if (!call.joined) {
    return (
      <View style={[page, { justifyContent: 'center', gap: 16 }]}>
        <Text size={22} weight="black" color={c.callText} style={{ textAlign: 'center' }}>
          {host ? 'Хурал нээх' : call.live ? call.live.title : 'Хурал эхлээгүй байна'}
        </Text>
        {host && <TextField label="Хурлын сэдэв" value={topic} onChangeText={setTopic} />}
        {!host && !call.live && <Text color={c.link} style={{ textAlign: 'center' }}>Ажилтан хурлыг эхлүүлмэгц энд "Нэгдэх" товч гарна.</Text>}
        {call.error ? <Notice tone="orange">{call.error}</Notice> : null}
        {(host || call.live) && <Button title={host ? 'Хурал нээх' : 'Нэгдэх'} icon="videocam" onPress={() => call.join(host ? { title: topic.trim() || 'Хурал', entrance: null } : undefined)} />}
        <Button title="Буцах" variant="ghost" onPress={() => router.back()} />
      </View>
    )
  }

  const speaker = host ? null : call.people.find((p) => p.host)
  const others = call.people.filter((p) => p !== speaker)
  const agenda = meeting?.agenda ?? []

  return (
    <View style={page}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text size={17} weight="black" color={c.callText} numberOfLines={1}>{call.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.live }} />
            <Text size={13} color={c.link}>Шууд · {mmss(seconds)}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: c.glass }} accessibilityLabel={`${call.people.length + 1} оролцогч`}>
          <MaterialIcons name="group" size={18} color={c.callText} />
          <Text weight="bold" color={c.callText}>{call.people.length + 1}</Text>
        </View>
      </View>

      {agenda.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderRadius: 12, backgroundColor: c.tintYellow }}>
          <Text size={14} weight="bold" color={c.yellow}>Асуудал 1/{agenda.length}</Text>
          <Text size={14} weight="bold" color={c.callText} numberOfLines={1} style={{ flex: 1 }}>{agenda[0].title}</Text>
        </View>
      )}

      <View style={{ height: 210, borderRadius: 20, overflow: 'hidden', backgroundColor: c.callTile, alignItems: 'center', justifyContent: 'center' }}>
        {host && call.self?.video && call.cam ? (
          <RTCView streamURL={call.self.stream.toURL()} objectFit="cover" mirror style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        ) : speaker?.cam ? (
          <RTCView streamURL={speaker.stream.toURL()} objectFit="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        ) : (
          <MaterialIcons name="person" size={72} color={c.muted} />
        )}
        <View style={{ position: 'absolute', left: 12, bottom: 12, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: c.backdrop }}>
          <Text size={14} weight="bold" color={c.callText}>{host ? `${user.name} · Хөтлөгч` : speaker ? `${speaker.name} · СӨХ` : 'Хөтлөгч холбогдож байна…'}</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {!host && <Tile self name={user.name} sub="Та" mic={call.mic} />}
        {others.slice(0, host ? 5 : 4).map((p) => <Tile key={p.id} name={p.name} sub={p.unit} mic={p.mic} stream={p.stream} video={p.cam} />)}
        {others.length > (host ? 5 : 4) && (
          <View style={{ flexBasis: '31%', flexGrow: 1, height: 104, borderRadius: 16, backgroundColor: c.glass, alignItems: 'center', justifyContent: 'center' }}>
            <Text size={20} display color={c.callText}>+{others.length - (host ? 5 : 4)}</Text>
            <Text size={12} color={c.link}>оролцогч</Text>
          </View>
        )}
      </View>

      {call.error ? <Notice tone="orange">{call.error}</Notice> : null}
      <View style={{ flex: 1 }} />

      <View style={{ flexDirection: 'row', gap: 6 }}>
        <Control icon={call.mic ? 'mic' : 'mic-off'} label={call.mic ? 'Мик асаалттай' : 'Мик унтраалттай'} on={call.mic} onPress={() => call.toggle('audio')} />
        {host && <Control icon={call.cam ? 'videocam' : 'videocam-off'} label={call.cam ? 'Камер' : 'Камер унтраалттай'} on={call.cam} onPress={() => call.toggle('video')} />}
        {!host && <Control icon="high-quality" label={QUALITY[call.quality]} on={call.quality === 'f'} onPress={() => call.setQuality(NEXT[call.quality])} />}
        <Control icon="chat-bubble-outline" label="Чат" onPress={() => setChat(true)} />
        <Control icon="call-end" label={host ? 'Дуусгах' : 'Гарах'} danger onPress={leave} />
      </View>

      <BottomSheet visible={chat} title="Хурлын чат" onClose={() => setChat(false)}>
        <View style={{ height: 420 }}>
          <ChatThread chat={{ messages: call.messages, error: '', send: async (t) => call.sendChat(t) }} me={call.me ?? {}} placeholder="Хуралд мессеж бичих…" />
        </View>
      </BottomSheet>
    </View>
  )
}
