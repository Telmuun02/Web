/**
 * Үндсэн навигаци (Stack), бүгдийг AuthProvider ороно. Фонт (Onest, Unbounded) ачаалж дуустал юу ч харуулахгүй.
 *   index — role-оор нь чиглүүлнэ
 *   (resident) — оршин суугч, admin — ажилтан: хуудсуудыг тус тусын _layout.js-ээс харна
 *   login, register, forgot-password — нэвтрээгүй үед
 */
import { Stack } from 'expo-router'
import { useFonts } from 'expo-font'
import { Onest_400Regular, Onest_500Medium, Onest_600SemiBold, Onest_700Bold, Onest_800ExtraBold } from '@expo-google-fonts/onest'
import { Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded'
import { AuthProvider } from '../lib/auth'

export default function RootLayout() {
  const [loaded] = useFonts({ Onest_400Regular, Onest_500Medium, Onest_600SemiBold, Onest_700Bold, Onest_800ExtraBold, Unbounded_800ExtraBold })
  if (!loaded) return null

  return (
    <AuthProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </AuthProvider>
  )
}
