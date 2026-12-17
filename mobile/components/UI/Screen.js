/**
 * Screen({ children, scroll, style }) — хуудасны их бие: дэвсгэр өнгө, padding 16, хэсэг хооронд 14
 * scroll — анхдагч true (ScrollView); false бол энгийн View (чат гэх мэт өөрөө scroll-тэй хуудсанд)
 * onRefresh, refreshing — доош татаж шинэчлэх (useApi-ийн reload, loading)
 * header — padding-гүй дээд хэсэг (Header, хар хөх hero), children-ийн өмнө
 */
import { RefreshControl, ScrollView, View } from 'react-native'
import { useTheme } from '../../lib/theme'

export default function Screen({ children, scroll = true, style, onRefresh, refreshing = false, header }) {
  const c = useTheme()
  const body = [{ padding: 16, gap: 14 }, style]
  if (!scroll) return <View style={{ flex: 1, backgroundColor: c.pageBg }}>{header}<View style={[{ flex: 1 }, body]}>{children}</View></View>
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.pageBg }}
      refreshControl={onRefresh && <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.mutedText} />}
    >
      {header}
      <View style={body}>{children}</View>
    </ScrollView>
  )
}
