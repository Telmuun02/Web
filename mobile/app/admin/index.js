import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useAuth } from '../../lib/auth'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { ago, money } from '../../lib/format'
import { categories } from '../../lib/labels'
import NotificationBell from '../../components/NotificationBell'
import { AppBar, Badge, Button, Card, ChatbotFab, EntranceGrid, Loading, MenuRow, Notice, Pill, ProgressBar, QuickGrid, Screen, SectionTitle, Segmented, Text } from '../../components/UI'

const go = (href) => () => router.push(href)

function Kpi({ label, value, sub, dot, red, href }) {
  const c = useTheme()
  return (
    <Card onPress={go(href)} style={{ flexBasis: '47%', flexGrow: 1, gap: 4, padding: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text size={13} weight="bold" color={c.mutedText}>{label}</Text>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />
      </View>
      <Text size={22} display color={red ? c.onRed : c.text}>{value}</Text>
      <Text size={12} color={c.mutedText}>{sub}</Text>
    </Card>
  )
}

function Alerts({ alerts, onDone }) {
  const c = useTheme()
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')

  async function resolve(id) {
    try {
      await api.patch(`/admin/alerts/${id}`)
      onDone()
    } catch (err) {
      setMessage(err.message)
    }
  }

  if (!alerts.length) return <Notice tone="green" icon="check-circle-outline">Идэвхтэй анхааруулга алга</Notice>

  return (
    <View style={{ borderRadius: 18, backgroundColor: c.tintRed }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }}>
        <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.onRed }} />
        <View style={{ flex: 1 }}>
          <Text weight="black" color={c.onRed}>{alerts.length} анхааруулга</Text>
          <Text size={13} color={c.onRed} numberOfLines={1}>{alerts.map((a) => a.title).join(' · ')}</Text>
        </View>
        <MaterialIcons name={open ? 'expand-less' : 'expand-more'} size={22} color={c.onRed} />
      </Pressable>
      {open && (
        <View style={{ gap: 8, paddingHorizontal: 10, paddingBottom: 10 }}>
          {message ? <Text size={13} color={c.onRed}>{message}</Text> : null}
          {alerts.map((a) => (
            <View key={a.id} style={{ gap: 8, padding: 12, borderRadius: 14, backgroundColor: c.surface }}>
              <Text weight="bold">{a.title}</Text>
              <Text size={13} color={c.mutedText}>{a.note ? `${a.note} · ` : ''}{ago(a.created_at)}</Text>
              <Button title="Хүлээж авлаа" variant="outline" small onPress={() => resolve(a.id)} style={{ alignSelf: 'flex-start' }} />
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

function Rows({ items, empty, render }) {
  const c = useTheme()
  return (
    <Card style={{ gap: 0 }}>
      {items.length === 0 && <Text color={c.mutedText}>{empty}</Text>}
      {items.map((it, i) => (
        <View key={it.id ?? it.unit_id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.lineSoft }}>
          {render(it)}
        </View>
      ))}
    </Card>
  )
}

export default function Dashboard() {
  const c = useTheme()
  const { user } = useAuth()
  const { data, error, loading, reload } = useApi('/admin/dashboard', ['payments', 'invoices', 'requests', 'polls', 'poll_votes'])
  const counts = useApi('/admin/requests/counts', ['requests']).data
  const chat = useApi('/messages', ['chat_messages']).data
  const [tab, setTab] = useState('requests')
  if (!data) return <Loading error={error} onRetry={reload} />

  const { today, month, openRequests, building, payments, requests, poll, debtors, alerts } = data
  const threads = chat?.threads ?? []
  const unread = threads.reduce((sum, t) => sum + t.unread, 0)
  const fresh = counts?.new ?? 0
  const turnout = poll?.units ? Math.round((poll.voted / poll.units) * 100) : 0
  const reached = poll && turnout >= poll.threshold

  return (
    <View style={{ flex: 1 }}>
      <AppBar title="Шууд самбар" sub={`Сайн байна уу, ${user.name}`} right={<NotificationBell url="/admin/notifications" live={['requests', 'payments']} />} />
      <Screen onRefresh={reload} refreshing={loading} style={{ paddingBottom: 84 }}>
        <Card navy onPress={go('/admin/invoices')} style={{ gap: 14, borderRadius: 22 }}>
          <View style={{ gap: 4 }}>
            <Text size={14} color={c.link}>Өнөөдөр орсон · {today.count} төлбөр</Text>
            <Text size={28} display color={c.yellow}>{money(today.amount)}</Text>
          </View>
          <View style={{ height: 1, backgroundColor: c.glass }} />
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
            <View style={{ flex: 1 }}><EntranceGrid entrances={building} /></View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Text size={32} display color={c.white}>{month.units ? Math.round((month.paidUnits / month.units) * 100) : 0}%</Text>
              <Text size={12} color={c.link}>Сарын төлөлт</Text>
              <Text size={12} color={c.link}>{month.paidUnits}/{month.units} айл</Text>
            </View>
          </View>
        </Card>

        <Alerts alerts={alerts} onDone={reload} />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Kpi label="Төлөөгүй айл" value={month.units - month.paidUnits} sub="Энэ сар" red dot={c.onRed} href="/admin/invoices" />
          <Kpi label="Нээлттэй хүсэлт" value={openRequests} sub={`${fresh} нь шинэ`} dot={fresh ? c.yellow : c.ok} href="/admin/requests" />
          <Kpi label="Уншаагүй чат" value={unread} sub="Оршин суугчдаас" dot={unread ? c.yellow : c.ok} href="/admin/chat" />
          <Kpi label="Сард орсон" value={`${(month.collected / 1e6).toFixed(1)} сая`} sub={`Нийт ${(month.billed / 1e6).toFixed(1)} сая₮`} dot={c.ok} href="/admin/reports" />
        </View>

        <QuickGrid
          items={[
            { label: 'Нэхэмжлэл', icon: 'receipt-long', onPress: go('/admin/invoices') },
            { label: 'Зарлал', icon: 'campaign', onPress: go('/admin/announcements') },
            { label: 'Санал', icon: 'how-to-vote', onPress: go('/admin/polls') },
            { label: 'Хурал', icon: 'videocam', onPress: go('/admin/meeting') },
          ]}
        />

        <Segmented
          label="Жагсаалт"
          options={[{ value: 'requests', label: 'Хүсэлт', badge: fresh }, { value: 'payments', label: 'Төлбөр' }, { value: 'debtors', label: 'Өр' }]}
          value={tab}
          onChange={setTab}
        />

        {tab === 'requests' && (
          <>
            {requests.length === 0 && <Text color={c.mutedText} style={{ textAlign: 'center' }}>Нээлттэй хүсэлт алга</Text>}
            {requests.map((r) => (
              <Card key={r.id} onPress={go('/admin/requests')} style={{ gap: 8, padding: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <Text size={13} color={c.mutedText}><Text size={14} weight="black">{r.unit}</Text> · {categories[r.category] ?? r.category}</Text>
                  {!r.seen && <Pill tone="yellow" label="Шинэ" />}
                </View>
                <Text weight="bold">{r.title}</Text>
                <Text size={13} weight="bold" color={r.seen ? c.onGreen : c.onRed}>{r.seen ? `Хүлээж авсан${r.who ? ` · ${r.who}` : ''}` : `Хүлээгдэж байна · ${ago(r.createdAt)}`}</Text>
              </Card>
            ))}
            <Button title={`Бүх хүсэлт (${openRequests})`} variant="outline" small onPress={go('/admin/requests')} />
          </>
        )}

        {tab === 'payments' && (
          <Rows
            items={payments}
            empty="Төлбөр алга"
            render={(p) => (
              <>
                <Text weight="black" style={{ width: 52 }}>{p.unit}</Text>
                <View style={{ flex: 1 }}>
                  <Text size={14} weight="semibold">{p.name}</Text>
                  <Text size={12} color={c.mutedText}>{p.via} · {ago(p.paidAt)}</Text>
                </View>
                <Text weight="black" color={c.onGreen}>+{money(p.amount)}</Text>
              </>
            )}
          />
        )}

        {tab === 'debtors' && (
          <Rows
            items={debtors}
            empty="Өртэй айл алга"
            render={(d) => (
              <>
                <Text weight="black" style={{ width: 52 }}>{d.code}</Text>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text size={14} weight="semibold">{d.name ?? '—'}</Text>
                  <Pill tone={d.months >= 2 ? 'red' : 'orange'} label={`${d.months} сар хэтэрсэн`} />
                </View>
                <Text weight="black" color={c.onRed}>{money(d.debt)}</Text>
              </>
            )}
          />
        )}

        {poll && (
          <Card onPress={go('/admin/polls')} style={{ backgroundColor: reached ? c.tintGreen : c.tintOrange, elevation: 0, shadowOpacity: 0 }}>
            <Text size={13} weight="black" color={reached ? c.onGreen : c.onOrange}>Санал хураалт · ирц {turnout}%</Text>
            <Text weight="bold">{poll.title}</Text>
            <ProgressBar value={turnout / 100} mark={poll.threshold} label={`${poll.voted}/${poll.units} тоот · босго ${poll.threshold}%`} />
          </Card>
        )}

        {threads.length > 0 && (
          <Card style={{ gap: 4 }}>
            <SectionTitle title="Оршин суугчдын чат" action="Бүгд" onPress={go('/admin/chat')} />
            {threads.slice(0, 2).map((t, i) => (
              <View key={t.room} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <MenuRow first={i === 0} icon="home" label={`${t.unit.code} тоот`} sub={t.last?.body ?? '…'} right={null} onPress={go('/admin/chat')} />
                </View>
                {t.unread > 0 && <Badge count={t.unread} />}
              </View>
            ))}
          </Card>
        )}

        <Button title="Зарлал нийтлэх" icon="add" onPress={go('/admin/announcements')} />
      </Screen>
      <ChatbotFab onPress={go('/admin/assistant')} />
    </View>
  )
}
