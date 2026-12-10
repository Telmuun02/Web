/**
 * Оршин суугчийн нүүр — /home (вэбийн resident/Home.jsx, дизайны Main)
 * Хар хөх hero: огноо, мэндчилгээ, од (→ /room), чат товч, орцны байшин (төлсөн айл гэрэлтэй, дарвал /room).
 * Доор: энэ сарын төлбөрийн карт (→ /pay), удахгүй болох хурал (→ /meeting), сүүлийн зарлал, миний хүсэлтийн явц, камер.
 * GET /api/resident/home → { unit, entrance: { units: [{ id, floor, paid }] }, bill, news, meeting, request: { latest, done_count } }
 * GET /api/resident/cameras — эхний 2 камер (дарвал /cameras-д видеог нь үзнэ)
 * "AI туслах" товч (ChatbotFab) → /assistant
 */
import { View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useAuth } from '../../lib/auth'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import { money, monthDay, monthOf, relativeDay } from '../../lib/format'
import { stageStep, steps, requestNote } from '../../lib/requests'
import {
  BuildingHero, Button, CameraTile, Card, ChatbotFab, EventCard, IconButton, Loading, Pill, ProgressBar, Screen, SectionTitle, Stepper, Text,
} from '../../components/UI'

const weekdays = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба']
const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

export default function Home() {
  const c = useTheme()
  const { top } = useSafeAreaInsets()
  const { user } = useAuth()
  const { data, error, loading, reload } = useApi('/resident/home', ['invoices', 'payments', 'announcements', 'requests', 'meetings'])
  const cameras = useApi('/resident/cameras').data?.cameras ?? []
  if (!data) return <Loading error={error} onRetry={reload} />

  const { unit, entrance, bill, news, meeting, request } = data
  const windows = entrance.units
  const paid = windows.filter((w) => w.paid).length
  const paidPercent = windows.length ? paid / windows.length : 0
  const myDark = !windows.find((w) => w.id === unit.id)?.paid
  const perFloor = {}
  windows.forEach((w) => (perFloor[w.floor ?? 0] = (perFloor[w.floor ?? 0] ?? 0) + 1))
  const columns = Math.max(1, ...Object.values(perFloor))
  const left = bill ? bill.amount - bill.paid : 0
  const today = new Date()
  const meetingAt = meeting && new Date(meeting.starts_at)
  const latest = request.latest

  const hero = (
    <View style={{ backgroundColor: c.navy, paddingTop: top + 16, paddingHorizontal: 16, paddingBottom: 52, gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text size={14} color={c.link}>{weekdays[today.getDay()]}, {today.getMonth() + 1}-р сарын {today.getDate()} · {unit.entrance}-р орц, {unit.code} тоот</Text>
          <Text size={22} weight="black" color={c.white}>Сайн байна уу, {user.name}</Text>
          <Button title={`${unit.stars} од · Миний өрөө`} icon="star" variant="ghost" small onPress={() => router.push('/room')} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
        </View>
        <IconButton icon="chat-bubble-outline" label="Чат" onPress={() => router.push('/chat')} />
      </View>
      <BuildingHero
        windows={windows.map((w) => ({ id: w.id, lit: w.paid, mine: w.id === unit.id }))}
        columns={columns}
        label={`${unit.entrance}-р орц: ${windows.length} айлын ${paid} нь төлбөрөө төлж гэрэлтэй, таны цонх ${myDark ? 'харанхуй' : 'гэрэлтэй'}. Миний өрөө рүү орох`}
        onPress={() => router.push('/room')}
      />
    </View>
  )

  return (
    <View style={{ flex: 1 }}>
    <Screen header={hero} onRefresh={reload} refreshing={loading} style={{ marginTop: -40, paddingBottom: 84 }}>
      <Card>
        {bill ? (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text weight="semibold" color={c.mutedText}>{monthOf(bill.period)}-р сарын төлбөр</Text>
              <Pill tone="yellow" label={`${monthDay(bill.due_date)} хүртэл`} />
            </View>
            <Text size={32} display>{money(left > 0 ? left : bill.amount)}</Text>
            {left <= 0 && <Text size={14} color={c.mutedText}>Бүрэн төлөгдсөн</Text>}
          </>
        ) : (
          <Text weight="bold">Энэ сарын нэхэмжлэл хараахан гараагүй байна</Text>
        )}
        <ProgressBar value={paidPercent} label={`Орцны ${Math.round(paidPercent * 100)}% нь төлж гэрлээ асаасан`} />
        {left > 0 ? (
          <Button title="Төлбөр төлж гэрлээ асаах" icon="lightbulb-outline" onPress={() => router.push('/pay')} />
        ) : (
          <Button title="Төлбөрийн түүх" variant="outline" small onPress={() => router.push('/pay')} />
        )}
      </Card>

      {meeting ? (
        <EventCard
          date={meetingAt}
          kicker={`${meeting.location} · ${weekdays[meetingAt.getDay()]} ${hhmm(meetingAt)}`}
          title={meeting.title}
          sub="Хуралд бэлдэх"
          onPress={() => router.push('/meeting')}
        />
      ) : (
        <Card onPress={() => router.push('/meeting')}>
          <Text color={c.mutedText}>Удахгүй болох хурал алга</Text>
        </Card>
      )}

      <Card>
        <SectionTitle title="Сүүлийн зарлал" action="Бүгд" onPress={() => router.push('/news')} />
        {news.length === 0 && <Text size={14} color={c.mutedText}>Зарлал алга</Text>}
        {news.map((n) => (
          <View key={n.id} style={{ gap: 4 }}>
            <Text size={12} weight="bold" color={n.important ? c.onRed : c.mutedText}>{n.important ? 'Чухал' : 'Мэдээлэл'} · {relativeDay(n.created_at)}</Text>
            <Text weight="semibold">{n.title}</Text>
          </View>
        ))}
      </Card>

      <Card>
        <SectionTitle title="Миний хүсэлт" action="+ Шинэ" onPress={() => router.push('/requests')} />
        {latest ? (
          <>
            <Text weight="semibold">{latest.title}</Text>
            <Stepper steps={steps} current={stageStep[latest.stage]} />
            <Text size={14} color={c.mutedText}>{requestNote(latest)}</Text>
          </>
        ) : (
          <Text size={14} color={c.mutedText}>Та одоогоор хүсэлт илгээгээгүй байна</Text>
        )}
        {request.done_count > (latest?.stage === 'done' ? 1 : 0) && (
          <Text size={14} color={c.mutedText}>Өөр {request.done_count - (latest?.stage === 'done' ? 1 : 0)} хүсэлт шийдэгдсэн</Text>
        )}
      </Card>

      <SectionTitle title="Камер" action={`Бүгдийг харах (${cameras.length})`} onPress={() => router.push('/cameras')} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {cameras.slice(0, 2).map((cam) => <CameraTile key={cam.id} name={cam.name} onPress={() => router.push('/cameras')} />)}
      </View>
    </Screen>
    <ChatbotFab onPress={() => router.push('/assistant')} />
    </View>
  )
}
