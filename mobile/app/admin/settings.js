import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import { positions } from '../../lib/labels'
import { Card, Loading, MenuRow, Notice, Screen, Text } from '../../components/UI'

export default function Settings() {
  const c = useTheme()
  const { data, error, loading, reload } = useApi('/admin/staff', ['admins'])
  if (!data) return <Loading error={error} onRetry={reload} />

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Card>
        <Text size={17} weight="black" accessibilityRole="header">Ажилтан ба эрх</Text>
        {data.map((s, i) => (
          <MenuRow key={s.id} first={i === 0} icon="badge" label={s.name} sub={`${positions[s.position] ?? 'Ажилтан'} · ${s.phone ?? s.email}`} right={null} />
        ))}
      </Card>
      <Notice tone="orange">Хураамж, төлбөр хүлээн авах арга, автомат үйлдлийг вэб дээр тохируулна.</Notice>
    </Screen>
  )
}
