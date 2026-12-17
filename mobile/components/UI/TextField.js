/**
 * TextField({ label, multiline, ...props }) — label-тай бичих талбар (радиус 14). props нь TextInput руу
 *   (value, onChangeText, placeholder, keyboardType, secureTextEntry ...). multiline — 4 мөр өндөр (TextArea)
 */
import { TextInput, View } from 'react-native'
import { fonts, useTheme } from '../../lib/theme'
import Text from './Text'

export default function TextField({ label, multiline, style, ...props }) {
  const c = useTheme()

  return (
    <View style={{ gap: 8 }}>
      {label && <Text weight="bold">{label}</Text>}
      <TextInput
        accessibilityLabel={label}
        multiline={multiline}
        placeholderTextColor={c.mutedText}
        style={[
          {
            minHeight: multiline ? 112 : 52,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: c.fieldBorder,
            backgroundColor: c.surface,
            paddingHorizontal: 14,
            paddingVertical: 12,
            textAlignVertical: multiline ? 'top' : 'center',
            fontFamily: fonts.regular,
            fontSize: 16,
            color: c.text,
          },
          style,
        ]}
        {...props}
      />
    </View>
  )
}
