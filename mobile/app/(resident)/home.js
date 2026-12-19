import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useAuth } from '../../lib/auth'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import { daysUntil, dueText, money, monthDay, monthOf, relativeDay } from '../../lib/format'
import { stageStep, steps, requestNote } from '../../lib/requests'
import NotificationBell from '../../components/NotificationBell'
import PollCard from '../../components/PollCard'
import {
  BuildingHero, Button, CameraTile, Card, ChatbotFab, EventCard, IconButton, Loading, Pill, QuickGrid, Screen, SectionTitle, Snow, Stepper, Text,
} from '../../components/UI'

const weekdays = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба']
const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

function Mini({ label, value }) {
  const c = useTheme()
  return (
    <View style={{ flex: 1, gap: 2, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, backgroundColor: c.pageBg }}>
      <Text size={11} color={c.mutedText}>{label}</Text>
      <Text size={13} weight="black">{value}</Text>
    </View>
  )
}

export default function Home() {
  const c = useTheme()
  const { top } = useSafeAreaInsets()
  const { user } = useAuth()
  const { data, error, loading, reload } = useApi('/resident/home', ['invoices', 'payments', 'announcements', 'requests', 'meetings'])
  const cameras = useApi('/resident/cameras').data?.cameras ?? []
  const polls = useApi('/resident/news', ['polls', 'poll_votes'])
  const rooms = useApi('/messages', ['chat_messages']).data?.rooms ?? []
  if (!data) return <Loading error={error} onRetry={reload} />

  const { unit, entrance, bill, news, meeting, request } = data
  const windows = entrance.units
  const paid = windows.filter((w) => w.paid).length
  const myDark = !windows.find((w) => w.id === unit.id)?.paid
  const perFloor = {}
  windows.forEach((w) => (perFloor[w.floor ?? 0] = (perFloor[w.floor ?? 0] ?? 0) + 1))
  const columns = Math.max(1, ...Object.values(perFloor))
  const left = bill ? bill.amount - bill.paid : 0
  const dueDays = bill ? daysUntil(bill.due_date) : 0
  const meetingAt = meeting && new Date(meeting.starts_at)
  const latest = request.latest
  const unread = rooms.reduce((sum, r) => sum + r.unread, 0)
  const toVote = polls.data?.active_polls.filter((p) => p.my_option_id == null) ?? []
  const poll = toVote[0] ?? polls.data?.active_polls[0]
  const onVoted = (next) => polls.setData((d) => ({ ...d, active_polls: d.active_polls.map((p) => (p.id === next.id ? next : p)) }))

  const quick = [
    { label: 'Төлбөр', icon: 'credit-card', badge: left > 0 ? 1 : 0, onPress: () => router.push('/pay') },
    { label: 'Хүсэлт', icon: 'build', onPress: () => router.push('/requests') },
    { label: 'Камер', icon: 'videocam', onPress: () => router.push('/cameras') },
    { label: 'Хурал', icon: 'groups', onPress: () => router.push('/meeting') },
    { label: 'Санал', icon: 'how-to-vote', badge: toVote.length, onPress: () => router.push({ pathname: '/news', params: { tab: 'polls' } }) },
    { label: 'Зарлал', icon: 'campaign', onPress: () => router.push({ pathname: '/news', params: { tab: 'posts' } }) },
    { label: 'Чат', icon: 'chat-bubble-outline', badge: unread, onPress: () => router.push('/chat') },
    { label: 'Миний өрөө', icon: 'weekend', onPress: () => router.push('/room') },
  ]

  const hero = (
    <View style={{ backgroundColor: c.sky, paddingTop: top + 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 18, paddingBottom: 14 }}>
        <Text size={22} weight="black" style={{ flex: 1 }}>Сайн байна уу,{'\n'}{user.name}</Text>
        <IconButton icon="chat-bubble-outline" label="Чат" badge={unread} light onPress={() => router.push('/chat')} />
        <NotificationBell url="/resident/notifications" live={['announcements', 'polls', 'meetings', 'requests', 'invoices']} light />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingHorizontal: 18 }}>
        <View style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'space-between', gap: 10, paddingBottom: 12 }}>
          <View style={{ alignSelf: 'flex-end', width: 50, height: 50, borderRadius: 25, borderWidth: 7, borderColor: c.sunGlow, backgroundColor: c.yellow }} />
          <View style={{ gap: 4 }}>
            <Text size={12} color={c.onSkySoft}>Орцоороо төлсөн айл</Text>
            <Text size={26} display>{paid}<Text size={14} display color={c.onSkySoft}> / {windows.length}</Text></Text>
          </View>
          <Pressable
            onPress={() => router.push('/room')}
            accessibilityRole="button"
            accessibilityLabel={`${unit.stars} од, миний өрөө`}
            style={({ pressed }) => ({ alignSelf: 'flex-start', minHeight: 44, paddingLeft: 10, paddingRight: 16, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.tintYellow, opacity: pressed ? 0.7 : 1 })}
          >
            <MaterialIcons name="star" size={28} color={c.yellow} />
            <Text size={16} weight="black" color={c.onYellow}>{unit.stars} од</Text>
          </Pressable>
        </View>
        <BuildingHero
          compact
          windows={windows.map((w) => ({ id: w.id, lit: w.paid, mine: w.id === unit.id }))}
          columns={columns}
          label={`${unit.entrance}-р орц: ${windows.length} айлын ${paid} нь төлбөрөө төлж гэрэлтэй, таны цонх ${myDark ? 'харанхуй' : 'гэрэлтэй'}. Миний өрөө рүү орох`}
          onPress={() => router.push('/room')}
        />
      </View>
      <View style={{ height: 46, borderTopWidth: 3, borderTopColor: c.groundEdge, backgroundColor: c.ground }} />
    </View>
  )

  return (
    <View style={{ flex: 1 }}>
    <Screen header={hero} onRefresh={reload} refreshing={loading} style={{ marginTop: -46, paddingBottom: 84 }}>
      <Card>
        {bill ? (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text weight="semibold" color={c.mutedText}>{monthOf(bill.period)}-р сарын төлбөр</Text>
              {(left > 0 || dueDays >= 0) && <Pill tone={dueDays < 0 ? 'red' : 'yellow'} label={dueText(dueDays)} />}
            </View>
            <Text size={30} display>{money(left > 0 ? left : bill.amount)}</Text>
            {left > 0 ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Mini label="Хугацаа" value={monthDay(bill.due_date)} />
                <Mini label="Нийт" value={money(bill.amount)} />
                <Mini label="Төлсөн" value={money(bill.paid)} />
              </View>
            ) : (
              <>
                <View style={{ gap: 2 }}>
                  <Text size={17} weight="black">Баярлалаа!</Text>
                  <Text size={14} color={c.mutedText}>Төлбөрөө төлж, орцоо гэрэлтүүлсэн танд талархъя.</Text>
                </View>
                <View style={{ height: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.tintGreen }}>
                  <MaterialIcons name="check-circle" size={22} color={c.onGreen} />
                  <Text size={16} weight="black" color={c.onGreen}>Бүрэн төлөгдсөн</Text>
                </View>
              </>
            )}
          </>
        ) : (
          <Text weight="bold">Энэ сарын нэхэмжлэл хараахан гараагүй байна</Text>
        )}
        {left > 0 ? (
          <Button title="Төлбөр төлж гэрлээ асаах" icon="lightbulb-outline" onPress={() => router.push('/pay')} />
        ) : (
          <Button title="Төлбөрийн түүх харах" variant="outline" style={{ borderColor: c.accent }} onPress={() => router.push('/pay')} />
        )}
      </Card>

      <QuickGrid items={quick} />

      <Card>
        <SectionTitle title="Миний хүсэлт" action="+ Шинэ" onPress={() => router.push('/requests')} />
        {latest ? (
          <>
            <Text weight="bold">{latest.title}</Text>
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

      {poll && <PollCard poll={poll} onVoted={onVoted} />}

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
          <SectionTitle title="Хурал" />
          <Text size={14} color={c.mutedText} style={{ paddingTop: 12, borderTopWidth: 1, borderTopColor: c.lineSoft }}>Удахгүй болох хурал алга</Text>
        </Card>
      )}

      <Card>
        <SectionTitle title="Зарлал" action="Бүгд ›" onPress={() => router.push({ pathname: '/news', params: { tab: 'posts' } })} />
        {news.length === 0 && <Text size={14} color={c.mutedText}>Зарлал алга</Text>}
        {news.map((n) => (
          <View key={n.id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.lineSoft }}>
            <Pill tone={n.important ? 'red' : 'navy'} label={n.important ? 'Чухал' : 'Мэдээ'} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text size={14} weight="bold">{n.title}</Text>
              <Text size={12} color={c.mutedText}>{relativeDay(n.created_at)}</Text>
            </View>
          </View>
        ))}
      </Card>

      <SectionTitle title="Камер" action={`Бүгдийг харах (${cameras.length})`} onPress={() => router.push('/cameras')} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {cameras.slice(0, 2).map((cam) => <CameraTile key={cam.id} name={cam.name} onPress={() => router.push('/cameras')} />)}
      </View>
    </Screen>
    <Snow />
    <ChatbotFab onPress={() => router.push('/assistant')} />
    </View>
  )
}
