import { View } from 'react-native'
import { router } from 'expo-router'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useAuth } from '../../lib/auth'
import { useTheme } from '../../lib/theme'
import { positions } from '../../lib/labels'
import { AppBar, Button, Card, MenuRow, Screen, Text } from '../../components/UI'

const items = [
  { href: '/admin/polls', label: 'Санал хураалт', sub: 'Ирц, дүн', icon: 'how-to-vote' },
  { href: '/admin/meeting', label: 'Шууд хурал', sub: 'Хурал нээх, бичлэг үзэх', icon: 'videocam' },
  { href: '/admin/units', label: 'Тоот ба оршин суугч', sub: 'Утас, бүртгэл холбох', icon: 'apartment' },
  { href: '/admin/reports', label: 'Тайлан', sub: 'Орлого, зарлага', icon: 'bar-chart' },
  { href: '/admin/settings', label: 'Тохиргоо', icon: 'settings' },
]

export default function AdminMenu() {
  const c = useTheme()
  const auth = useAuth()

  async function logout() {
    await auth.logout()
    router.replace('/login')
  }

  return (
    <View style={{ flex: 1 }}>
    <AppBar title="Цэс" />
    <Screen>
      <Card onPress={() => router.push('/admin/profile')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 3, borderColor: c.yellow, backgroundColor: c.brandBg, alignItems: 'center', justifyContent: 'center' }}>
          <Text size={20} display color={c.yellow}>{auth.user.name?.[0]}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text size={17} weight="black">{auth.user.name}</Text>
          <Text size={14} color={c.mutedText}>{positions[auth.user.position] ?? 'Ажилтан'}</Text>
        </View>
        <MaterialIcons name="chevron-right" size={24} color={c.mutedText} />
      </Card>
      <Card>
        {items.map((m, i) => <MenuRow key={m.href} first={i === 0} icon={m.icon} label={m.label} sub={m.sub} onPress={() => router.push(m.href)} />)}
      </Card>
      <Button title="Гарах" variant="danger" icon="logout" onPress={logout} />
    </Screen>
    </View>
  )
}
