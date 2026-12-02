/**
 * ChatInput({ value, onChangeText, onSend, onAttach, placeholder }) — чатын доод мөр: зураг хавсаргах, бичих талбар, шар илгээх товч
 * Хоосон үед илгээх товч идэвхгүй
 */
import { TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fonts, useTheme } from '../../lib/theme'
import IconButton from './IconButton'
import Button from './Button'

export default function ChatInput({ value, onChangeText, onSend, onAttach, placeholder = 'Мессеж бичих' }) {
  const c = useTheme()
  const { bottom } = useSafeAreaInsets()

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, paddingBottom: bottom + 10, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.lineSoft }}>
      {onAttach && <IconButton icon="image" label="Зураг хавсаргах" onPress={onAttach} light />}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSend}
        placeholder={placeholder}
        placeholderTextColor={c.mutedText}
        accessibilityLabel={placeholder}
        style={{ flex: 1, height: 44, borderRadius: 22, borderWidth: 1, borderColor: c.fieldBorder, paddingHorizontal: 16, fontFamily: fonts.regular, fontSize: 16, color: c.text, backgroundColor: c.pageBg }}
      />
      <Button label="Илгээх" icon="send" small onPress={onSend} disabled={!value?.trim()} style={{ width: 44, paddingHorizontal: 0, borderRadius: 22 }} />
    </View>
  )
}
