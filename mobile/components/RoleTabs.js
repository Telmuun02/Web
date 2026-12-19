import { Pressable, View } from 'react-native'
import { Redirect, router, Tabs, usePathname } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useAuth } from '../lib/auth'
import { fonts, useTheme } from '../lib/theme'

export default function RoleTabs({ role, level, pages }) {
  const { user } = useAuth()
  const c = useTheme()
  const path = usePathname()
  const { bottom } = useSafeAreaInsets()
  if (user === undefined) return null
  if (!user) return <Redirect href="/login" />
  if (user.role !== role || (level && (user.level || 'admin') !== level)) return <Redirect href="/" />

  const lightPage = pages.some((p) => p.light && path === `/${p.name}`)

  return (
    <>
    <StatusBar style={lightPage ? 'dark' : 'light'} />
    <Tabs
      screenOptions={{
        sceneStyle: { backgroundColor: c.pageBg },
        headerStyle: { backgroundColor: c.brandBg },
        headerTintColor: '#fff',
        headerTitleStyle: { fontFamily: fonts.black },
        tabBarStyle: { backgroundColor: c.brandBg, borderTopWidth: 0, height: 64 + bottom, paddingTop: 8, paddingBottom: bottom + 6 },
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
            tabBarItemStyle: p.icon ? undefined : { display: 'none' },
            headerShown: p.header !== false && !p.full && !p.light,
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
    </>
  )
}
