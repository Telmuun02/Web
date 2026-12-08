/**
 * RoleTabs({ role, level, pages }) — доод талын tab-ууд + хамгаалалт (вэбийн RequireRole шиг)
 * Нэвтрээгүй бол /login, өөр role (эсвэл level өгсөн бол өөр level — admin | super) -той бол / (тэндээс өөрийнх нь нүүр рүү) шилжүүлнэ.
 * pages: [{ name, title, icon? }] — name нь тухайн хавтас дахь файлын зам (жишээ нь 'meeting/recordings/[id]').
 *   icon (MaterialIcons) байвал доод tab-д гарна, байхгүй бол нуугдана — тэр хуудас руу router.push/Link-ээр орно.
 *   header: false — navigator-ийн толгойг нууна (хуудас өөрийн Header-тэй). Нуугдмал хуудасны толгойд буцах товч
 *   (router.back, түүх байхгүй бол role-ийн нүүр рүү). full: true — толгой, tab bar хоёулаа нуугдана (шууд хурал)
 * Дизайн: хар хөх tab bar, идэвхтэй tab — шар "pill" дотор хар хөх дүрс, шар бичиг
 * Утасны доод товчнууд (Android 3 товч, iPhone-ий зураас) — tab bar доод зайгаа (insets.bottom) нэмж, хар хөх нь тэдний ард үргэлжилнэ
 */

import { Pressable, View } from 'react-native'
import { Redirect, router, Tabs } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useAuth } from '../lib/auth'
import { fonts, useTheme } from '../lib/theme'

export default function RoleTabs({ role, level, pages }) {
  const { user } = useAuth()
  const c = useTheme()
  const { bottom } = useSafeAreaInsets()
  if (user === undefined) return null
  if (!user) return <Redirect href="/login" />
  if (user.role !== role || (level && (user.level || 'admin') !== level)) return <Redirect href="/" />

  return (
    <Tabs
      screenOptions={{
        sceneStyle: { backgroundColor: c.pageBg },
        headerStyle: { backgroundColor: c.navy },
        headerTintColor: '#fff',
        headerTitleStyle: { fontFamily: fonts.black },
        tabBarStyle: { backgroundColor: c.navy, borderTopWidth: 0, height: 64 + bottom, paddingTop: 8, paddingBottom: bottom + 6 },
        tabBarActiveTintColor: c.yellow,
        tabBarInactiveTintColor: c.link,
        tabBarLabelStyle: { fontSize: 12, fontFamily: fonts.bold },
      }}
    >
      {pages.map((p) => (
        <Tabs.Screen
          key={p.name}
          name={p.name}
          options={{
            title: p.title,
            href: p.icon ? undefined : null,
            headerShown: p.header !== false && !p.full,
            ...(p.full && { tabBarStyle: { display: 'none' } }),
            headerLeft: p.icon
              ? undefined
              : () => (
                  <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityRole="button" accessibilityLabel="Буцах" hitSlop={10} style={{ paddingHorizontal: 16 }}>
                    <MaterialIcons name="arrow-back" size={24} color={c.white} />
                  </Pressable>
                ),
            tabBarIcon: ({ focused, color }) => (
              <View
                style={{
                  width: 54,
                  height: 32,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: focused ? c.yellow : 'transparent',
                }}
              >
                <MaterialIcons name={p.icon} size={22} color={focused ? c.navy : color} />
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  )
}
