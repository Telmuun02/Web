/**
 * Админууд ба эрх — /super/staff (вэбийн super/Admins.jsx)
 * Өөрт харьяалагдах ажилтнууд; дарахад бүртгэлийг хаах/сэргээх
 * GET /api/super/admins, PATCH /api/super/admins/:id { active }
 *
 * toggle(a) - төлөвийг солиод жагсаалтад шинэчилнэ
 */
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { positions } from '../../lib/labels'
import { Card, Loading, MenuRow, Notice, Screen, Text } from '../../components/UI'

export default function SuperStaff() {
  const { data, error, loading, reload, setData } = useApi('/super/admins')
  if (!data) return <Loading error={error} onRetry={reload} />

  async function toggle(a) {
    const updated = await api.patch(`/super/admins/${a.id}`, { active: !a.active })
    setData((list) => list.map((x) => (x.id === a.id ? updated : x)))
  }

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Notice icon="touch-app">Мөрөн дээр дарж бүртгэлийг хаах/сэргээнэ</Notice>
      <Card>
        {data.length === 0 && <Text>Ажилтан алга.</Text>}
        {data.map((a, i) => (
          <MenuRow
            key={a.id}
            first={i === 0}
            label={a.name}
            sub={`${positions[a.position] || 'Ажилтан'} · ${a.email}`}
            value={a.active ? 'Идэвхтэй' : 'Хаасан'}
            right={a.active ? 'block' : 'restore'}
            onPress={() => toggle(a)}
          />
        ))}
      </Card>
    </Screen>
  )
}
