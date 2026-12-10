/**
 * Төлбөр — /pay (вэбийн resident/Pay.jsx, дизайны Pay). Нүүрний төлбөрийн картаас орно.
 * Энэ сарын задаргаа, QR (жишээ — QPay холбогдох хүртэл), банкууд, төлбөрийн түүх.
 * GET /api/resident/pay → { unit, invoice: { period, due_date, amount, paid, lines }, debt, entrance_light: { units, paid }, history }
 * POST /api/resident/pay — төлсөн мэт бүртгэнэ (демо) → дээрхтэй ижил + { stars, starsAdded }
 *
 * Түүхийн мөр бүрт "PDF" — баримтыг PDF болгож хуваалцана (lib/receipt.js)
 * payDemo() - демо төлбөр; төлөгдсөн бол "Таны гэрэл асаалаа" (+од авсан бол Миний өрөө товч)
 */
import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useAuth } from '../../lib/auth'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { money, monthDay, monthOf } from '../../lib/format'
import { shareReceipt } from '../../lib/receipt'
import { Button, Card, Loading, Notice, PayQR, Screen, Text } from '../../components/UI'

const methodNames = { qpay: 'QPay', bank: 'Дансаар', cash: 'Бэлнээр', card: 'Картаар' }
const banks = ['Хаан', 'Голомт', 'ХХБ', 'Бусад']

function Line({ label, value, bold }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text weight={bold ? 'black' : 'regular'}>{label}</Text>
      <Text weight={bold ? 'black' : 'semibold'}>{value}</Text>
    </View>
  )
}

export default function Pay() {
  const c = useTheme()
  const { user } = useAuth()
  const { data, error, loading, reload, setData } = useApi('/resident/pay', ['invoices', 'payments'])
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')
  if (!data) return <Loading error={error} onRetry={reload} />

  const { unit, invoice, debt, entrance_light: light, history } = data
  const left = invoice ? invoice.amount - invoice.paid : 0
  const paid = Boolean(invoice) && left <= 0
  const month = invoice ? monthOf(invoice.period) : new Date().getMonth() + 1

  async function payDemo() {
    setSending(true)
    setMessage('')
    try {
      setData(await api.post('/resident/pay'))
    } catch (err) {
      setMessage(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Text size={14} color={c.mutedText}>
        {invoice ? `${month}-р сар · ${unit.code} тоот · төлөх хугацаа ${monthDay(invoice.due_date)}` : `${unit.code} тоот`}
      </Text>

      {paid ? (
        <Card navy style={{ alignItems: 'center' }}>
          <Text size={22} weight="black" color={c.yellow}>Таны гэрэл асаалаа</Text>
          <Text color={c.white} style={{ textAlign: 'center' }}>Баярлалаа, {user.name}. {month}-р сарын төлбөр {money(invoice.amount)} бүрэн төлөгдлөө.</Text>
          <Text size={14} color={c.link}>{light.units} айлын {light.paid} нь төлсөн</Text>
          {data.starsAdded > 0 && <Text weight="black" color={c.yellow}>+{data.starsAdded} од авлаа! Одоо {data.stars} одтой</Text>}
          {data.starsAdded > 0 && <Button title="Миний өрөө" variant="ghost" small onPress={() => router.push('/room')} />}
        </Card>
      ) : invoice ? (
        <Card>
          <PayQR />
          <Text weight="black" style={{ textAlign: 'center' }}>Банкны апп-аараа QR уншуулна уу</Text>
          <Text size={14} color={c.mutedText} style={{ textAlign: 'center' }}>эсвэл банкаа сонгоно уу</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {banks.map((b) => <Button key={b} title={b} variant="outline" small style={{ flexBasis: '47%', flexGrow: 1 }} />)}
          </View>
          {message ? <Notice tone="red">{message}</Notice> : null}
          <Button title={sending ? 'Бүртгэж байна…' : `Төлсөн гэж дуурайх (демо) · ${money(left)}`} variant="dark" onPress={payDemo} disabled={sending} />
        </Card>
      ) : (
        <Card>
          <Text weight="bold">Төлөх нэхэмжлэл алга</Text>
        </Card>
      )}

      {invoice && (
        <Card>
          <Text size={17} weight="black" accessibilityRole="header">Задаргаа</Text>
          {invoice.lines.map((l) => <Line key={l.name} label={l.name} value={money(l.amount)} />)}
          {invoice.paid > 0 && <Line label="Төлсөн" value={`−${money(invoice.paid)}`} />}
          {debt > 0 && <Line label="Өмнөх саруудын өр" value={money(debt)} />}
          <View style={{ height: 1, backgroundColor: c.line }} />
          <Line label="Энэ сард төлөх" value={money(Math.max(left, 0))} bold />
        </Card>
      )}

      <Notice tone="yellow" icon="lightbulb-outline">
        Төлмөгц орцны зураг дээр таны цонх гэрэлтэнэ. Одоогоор {light.units} айлын {light.paid} нь гэрэлтэй.
      </Notice>

      <Card>
        <Text size={17} weight="black" accessibilityRole="header">Төлбөрийн түүх</Text>
        {history.length === 0 && <Text color={c.mutedText}>Төлбөрийн түүх алга</Text>}
        {history.map((h, i) => (
          <View key={h.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: i ? 10 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: c.lineSoft }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text weight="bold">{monthOf(h.period)}-р сар</Text>
              <Text size={13} color={c.mutedText}>{monthDay(h.paid_at)} · {methodNames[h.method] ?? h.method}</Text>
            </View>
            <Text weight="black">{money(h.amount)}</Text>
            <Button title="PDF" label={`${monthOf(h.period)}-р сарын баримт (PDF)`} small variant="outline" onPress={() => shareReceipt(h, unit, user).catch((err) => setMessage(err.message))} />
          </View>
        ))}
      </Card>
    </Screen>
  )
}
