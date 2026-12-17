/**
 * Loading({ error, onRetry }) — өгөгдөл ирэх хүртэл "Ачааллаж байна…", алдаа гарвал улаан Notice + "Дахин оролдох"
 *   if (!data) return <Loading error={error} onRetry={reload} />
 */
import { ActivityIndicator, View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Button from './Button'
import Notice from './Notice'

export default function Loading({ error, onRetry }) {
  const c = useTheme()

  return (
    <View style={{ flex: 1, padding: 16, gap: 12, justifyContent: 'center', backgroundColor: c.pageBg }}>
      {error ? (
        <>
          <Notice tone="red" icon="error-outline">{error}</Notice>
          {onRetry && <Button title="Дахин оролдох" variant="outline" small onPress={onRetry} />}
        </>
      ) : (
        <ActivityIndicator color={c.mutedText} accessibilityLabel="Ачааллаж байна" />
      )}
    </View>
  )
}
