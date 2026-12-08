/**
 * Хяналтын самбар — /super (вэбийн super/Dashboard.jsx)
 * Өөрийн ажилтнуудын тоо, энэ сарын үйлдэл, сүүлийн 10 үйлдэл
 * GET /api/super/dashboard
 */
import { router } from 'expo-router'
import useApi from '../../lib/useApi'
import { dateTime } from '../../lib/format'
import { Card, Loading, MenuRow, Screen, SectionTitle, StatGrid, Text } from '../../components/UI'

export default function SuperDashboard() {
  const { data, error, loading, reload } = useApi('/super/dashboard')
  if (!data) return <Loading error={error} onRetry={reload} />
  const { counts, team, recent } = data

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <StatGrid items={[
        { label: 'Нийт', value: counts.total },
        { label: 'Идэвхтэй', value: counts.active },
        { label: 'Хаасан', value: counts.blocked },
      ]} />

      <SectionTitle title="Энэ сарын үйлдэл" />
      <Card>
        {team.length === 0 && <Text>Ажилтан алга.</Text>}
        {team.map((a, i) => <MenuRow key={a.id} first={i === 0} label={a.name} value={String(a.month)} right={null} />)}
      </Card>

      <SectionTitle title="Сүүлийн үйлдэл" action="Бүгд" onPress={() => router.push('/super/audit')} />
      <Card>
        {recent.length === 0 && <Text>Үйлдэл алга.</Text>}
        {recent.map((r, i) => <MenuRow key={r.id} first={i === 0} label={r.who} sub={r.what} value={dateTime(r.at)} right={null} />)}
      </Card>
    </Screen>
  )
}
