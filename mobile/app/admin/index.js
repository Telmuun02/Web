/**
 * Самбар — /admin (вэбийн admin/Dashboard.jsx, дизайны AdminPhone)
 * Өнөөдрийн орлого, сарын төлөлт, нээлттэй хүсэлт; орц бүрийн төлөлтийн зураг; идэвхтэй санал хураалт;
 * сүүлийн төлбөр, шинэ хүсэлт, их өртэй айлууд.
 * Доод буланд "AI туслах" товч (ChatbotFab) → /admin/assistant
 * GET /api/admin/dashboard → { today, month, openRequests, building: [{ number, perFloor, units: [{ code, paid }] }], payments, requests, poll, debtors }
 */
import { View } from 'react-native'
import { router } from 'expo-router'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import { money, relativeDay } from '../../lib/format'
import { categories } from '../../lib/labels'
import { BuildingHero, Card, ChatbotFab, Loading, MenuRow, ProgressBar, Screen, SectionTitle, StatGrid, Text } from '../../components/UI'

export default function Dashboard() {
  const c = useTheme()
  const { data, error, loading, reload } = useApi('/admin/dashboard', ['payments', 'invoices', 'requests', 'polls', 'poll_votes'])
  if (!data) return <Loading error={error} onRetry={reload} />

  const { today, month, openRequests, building, payments, requests, poll, debtors } = data

  return (
    <View style={{ flex: 1 }}>
    <Screen onRefresh={reload} refreshing={loading} style={{ paddingBottom: 84 }}>
      <StatGrid
        items={[
          { label: 'Өнөөдрийн орлого', value: money(today.amount) },
          { label: 'Сард төлсөн айл', value: `${month.paidUnits}/${month.units}` },
          { label: 'Нээлттэй хүсэлт', value: openRequests },
        ]}
      />

      <Card navy>
        <Text weight="black" color={c.white}>Орцуудын төлөлт · {month.units ? Math.round((month.paidUnits / month.units) * 100) : 0}%</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', gap: 16 }}>
          {building.map((e) => (
            <View key={e.number} style={{ alignItems: 'center', gap: 6 }}>
              <BuildingHero windows={e.units.map((u) => ({ id: u.code, lit: u.paid }))} columns={e.perFloor} label={`${e.number}-р орц: ${e.units.filter((u) => u.paid).length}/${e.units.length} төлсөн`} />
              <Text size={13} color={c.link}>{e.number}-р орц</Text>
            </View>
          ))}
        </View>
      </Card>

      {poll && (
        <Card onPress={() => router.push('/admin/polls')}>
          <Text size={13} weight="bold" color={c.mutedText}>Идэвхтэй санал хураалт</Text>
          <Text weight="bold">{poll.title}</Text>
          <ProgressBar value={poll.units ? poll.voted / poll.units : 0} label={`${poll.voted}/${poll.units} айл · босго ${poll.threshold}%`} />
        </Card>
      )}

      <Card>
        <SectionTitle title="Шинэ хүсэлт" action="Бүгд" onPress={() => router.push('/admin/requests')} />
        {requests.length === 0 && <Text color={c.mutedText}>Шинэ хүсэлт алга</Text>}
        {requests.map((r, i) => (
          <MenuRow key={r.id} first={i === 0} label={r.title} sub={`${r.unit} · ${categories[r.category] ?? r.category} · ${relativeDay(r.createdAt)}`} onPress={() => router.push('/admin/requests')} />
        ))}
      </Card>

      <Card>
        <SectionTitle title="Сүүлийн төлбөр" action="Бүгд" onPress={() => router.push('/admin/invoices')} />
        {payments.length === 0 && <Text color={c.mutedText}>Төлбөр алга</Text>}
        {payments.map((p, i) => (
          <MenuRow key={p.id} first={i === 0} label={`${p.unit} · ${money(p.amount)}`} sub={`${p.via} · ${relativeDay(p.paidAt)}`} right={null} />
        ))}
      </Card>

      <Card>
        <Text size={17} weight="black" accessibilityRole="header">Их өртэй айлууд</Text>
        {debtors.length === 0 && <Text color={c.mutedText}>Өртэй айл алга</Text>}
        {debtors.map((d, i) => (
          <MenuRow key={d.unit_id} first={i === 0} label={`${d.code} · ${money(d.debt)}`} sub={`${d.name} · ${d.months} сар`} right={null} />
        ))}
      </Card>
    </Screen>
    <ChatbotFab onPress={() => router.push('/admin/assistant')} />
    </View>
  )
}
