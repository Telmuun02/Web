import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useAuth } from '../../lib/auth'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import { Button, Card, Loading, MenuRow, Pill, Screen, Switch, Text } from '../../components/UI'

const notifySettings = [
  { key: 'avatar', label: 'Хуралд аватартай орох', sub: 'Нүүр тань анхдагчаар нууцлагдана', on: true },
  { key: 'pay', label: 'Төлбөрийн сануулга', sub: 'Хугацаанаас 3 хоногийн өмнө', on: true },
  { key: 'meeting', label: 'Хурлын сануулга', sub: '1 цагийн өмнө', on: true },
  { key: 'news', label: 'Шинэ зарлал', sub: 'Чухал зарлал үргэлж ирнэ', on: false },
]

export default function Profile() {
  const c = useTheme()
  const { top } = useSafeAreaInsets()
  const auth = useAuth()
  const { data, error, loading, reload } = useApi('/resident/profile')
  const [prefs, setPrefs] = useState(Object.fromEntries(notifySettings.map((s) => [s.key, s.on])))
  if (!data) return <Loading error={error} onRetry={reload} />

  const { user, unit, family, on_time_months: onTime } = data

  async function logout() {
    await auth.logout()
    router.replace('/login')
  }

  const stats = [
    { label: 'Төлбөрийн түүх', value: `${onTime} сар цагтаа`, onPress: () => router.push('/pay') },
    { label: 'Бүртгэлтэй утас', value: `${family.length} утас` },
  ]

  const header = (
      <View style={{ backgroundColor: c.brandBg, paddingTop: top + 18, paddingHorizontal: 16, paddingBottom: 22, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: c.yellow, backgroundColor: c.glass, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name="person" size={38} color={c.yellow} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text size={22} weight="black" color={c.white}>{user.name}</Text>
          <Text color={c.link}>{unit ? `${unit.entrance}-р орц · ${unit.code} тоот` : 'Тоот бүртгэгдээгүй'}</Text>
        </View>
      </View>
  )

  return (
    <Screen header={header} onRefresh={reload} refreshing={loading}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {stats.map((s) => (
          <Card key={s.label} onPress={s.onPress} style={{ flex: 1, gap: 6 }}>
            <Text size={14} color={c.mutedText}>{s.label}</Text>
            <Text size={17} weight="black">{s.value}</Text>
          </Card>
        ))}
      </View>

      <Card>
        <MenuRow first icon="lock-reset" label="Нууц үг солих" onPress={() => router.push({ pathname: '/forgot-password', params: { login: user.phone ?? '' } })} />
        <MenuRow icon="weekend" label="Миний өрөө" onPress={() => router.push('/room')} />
        <MenuRow icon="videocam" label="Камер" onPress={() => router.push('/cameras')} />
      </Card>

      <Card>
        <Text size={15} weight="black" color={c.mutedText} accessibilityRole="header">Бүртгэлтэй утас</Text>
        {family.map((f) => (
          <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <MaterialIcons name="phone-iphone" size={22} color={c.text} />
            <View style={{ flex: 1 }}>
              <Text weight="semibold">{f.phone}</Text>
              <Text size={13} color={c.mutedText}>{f.me ? 'Та энэ утсаар нэвтэрсэн' : 'Гэр бүлийн гишүүн'}</Text>
            </View>
            <Pill tone={f.app ? 'green' : 'navy'} label={f.app ? 'Идэвхжсэн' : 'Бүртгүүлээгүй'} />
          </View>
        ))}
        <Text size={13} color={c.mutedText}>Утас нэмэх, хасах бол СӨХ-д хандана уу.</Text>
      </Card>

      <Card>
        <Text size={15} weight="black" color={c.mutedText} accessibilityRole="header">Хурал ба мэдэгдэл</Text>
        {notifySettings.map((s) => (
          <Switch key={s.key} label={s.label} sub={s.sub} value={prefs[s.key]} onChange={(v) => setPrefs((p) => ({ ...p, [s.key]: v }))} />
        ))}
      </Card>


      <Button title="Гарах" variant="danger" icon="logout" onPress={logout} />
    </Screen>
  )
}
