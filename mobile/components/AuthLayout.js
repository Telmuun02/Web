/**
 * AuthLayout({ children }) — нэвтрэх, бүртгүүлэх, нууц үг сэргээх хуудасны хүрээ:
 *   хар хөх дэвсгэр, дээр шар байшин + "СӨХ Hub", доор цагаан карт (children)
 * Гар гарахад KeyboardAvoidingView (padding) хуудсыг дээш шахна — Android edge-to-edge дээр ч ажиллана
 */
import { KeyboardAvoidingView, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../lib/theme'
import { Card, Text } from './UI'

export default function AuthLayout({ children }) {
  const c = useTheme()
  const { top, bottom } = useSafeAreaInsets()

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.navy }} behavior="padding">
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 16, paddingTop: top + 48, paddingBottom: bottom + 16, gap: 28 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 12 }}>
          <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name="apartment" size={40} color={c.navy} />
          </View>
          <Text size={26} display color={c.white}>СӨХ Hub</Text>
          <Text color={c.link}>Таны байрны цахим туслах</Text>
        </View>
        <Card style={{ gap: 16 }}>{children}</Card>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
