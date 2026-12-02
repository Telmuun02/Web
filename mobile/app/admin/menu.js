/**
 * Цэс — /admin/menu (дизайны AdminPhoneMenu): профайл, доод tab-д ороогүй хуудсууд, гарах
 *
 * logout() - token устгаад /login
 */
import { View } from 'react-native'
import { router } from 'expo-router'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useAuth } from '../../lib/auth'
import { useTheme } from '../../lib/theme'
import { Button, Card, MenuRow, Screen, Text } from '../../components/UI'

const items = [
  { href: '/admin/polls', label: 'Санал асуулга', icon: 'how-to-vote' },
  { href: '/admin/meeting', label: 'Хурал', icon: 'videocam' },
  { href: '/admin/units', label: 'Тоот ба оршин суугч', icon: 'apartment' },
  { href: '/admin/reports', label: 'Тайлан', icon: 'bar-chart' },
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
    <Screen>
      <Card onPress={() => router.push('/admin/profile')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: c.tintNavy, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name="person" size={30} color={c.text} />
        </View>
        <View style={{ flex: 1 }}>
          <Text size={17} weight="black">{auth.user.name}</Text>
          <Text size={14} color={c.mutedText}>{auth.user.email}</Text>
        </View>
        <MaterialIcons name="chevron-right" size={24} color={c.mutedText} />
      </Card>
      <Card>
        {items.map((m, i) => <MenuRow key={m.href} first={i === 0} icon={m.icon} label={m.label} onPress={() => router.push(m.href)} />)}
      </Card>
      <Button title="Гарах" variant="danger" icon="logout" onPress={logout} />
    </Screen>
  )
}
