import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, useWindowDimensions, View } from 'react-native'
import { isNewYear } from '../../lib/format'
import { useTheme } from '../../lib/theme'

const COUNT = 18

function Flake({ i, height }) {
  const c = useTheme()
  const [fall] = useState(() => new Animated.Value(0))

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(fall, { toValue: 1, duration: 9000 + ((i * 5) % 8) * 1000, easing: Easing.linear, useNativeDriver: true }),
    )
    const timer = setTimeout(() => loop.start(), i * 600)
    return () => {
      clearTimeout(timer)
      loop.stop()
    }
  }, [fall, i])

  return (
    <Animated.Text
      style={{
        position: 'absolute',
        top: -30,
        left: `${(i * 37) % 100}%`,
        fontSize: 10 + ((i * 7) % 12),
        color: c.snow,
        opacity: 0.8,
        transform: [
          { translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [0, height + 60] }) },
          { translateX: fall.interpolate({ inputRange: [0, 1], outputRange: [0, 30] }) },
          { rotate: fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
        ],
      }}
    >
      {'❄\uFE0E'}
    </Animated.Text>
  )
}

export default function Snow() {
  const { height } = useWindowDimensions()
  const [still, setStill] = useState(true)

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill)
  }, [])

  if (still || !isNewYear()) return null
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' }}
    >
      {Array.from({ length: COUNT }, (_, i) => <Flake key={i} i={i} height={height} />)}
    </View>
  )
}
