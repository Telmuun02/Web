/**
 * Card({ children, navy, onPress, style }) — цагаан карт: радиус 20, padding 16, сүүдэртэй
 * navy — хар хөх карт (хурал, санал хураалт, тойм); onPress байвал дарагддаг
 */
import { Pressable, View } from 'react-native'
import { useTheme } from '../../lib/theme'

export default function Card({ children, navy, onPress, style }) {
  const c = useTheme()
  const look = {
    backgroundColor: navy ? c.brandBg : c.surface,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    shadowColor: c.shadow,
    shadowOpacity: navy || c.dark ? 0 : 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: navy || c.dark ? 0 : 3,
  }

  if (!onPress) return <View style={[look, style]}>{children}</View>
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [look, { opacity: pressed ? 0.8 : 1 }, style]}>
      {children}
    </Pressable>
  )
}
