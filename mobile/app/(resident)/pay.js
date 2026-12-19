import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useAuth } from '../../lib/auth'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { money, monthDay, monthOf } from '../../lib/format'
import { shareReceipt } from '../../lib/receipt'
import { Button, Card, Loading, Notice, PageTitle, PayQR, ProgressBar, Screen, Text } from '../../components/UI'

const methodNames = { qpay: 'QPay', bank: 'Дансаар', cash: 'Бэлнээр', card: 'Картаар' }

function LitWindow() {
  const c = useTheme()
  return (
    <View accessibilityRole="image" accessibilityLabel="Таны цонх асав" style={{ width: 150, height: 118, borderRadius: 12, borderWidth: 8, borderColor: c.roof, backgroundColor: c.yellow, marginVertical: 8 }}>
      <View style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 6, marginLeft: -3, backgroundColor: c.roof }} />
      <View style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 6, marginTop: -3, backgroundColor: c.roof }} />
    </View>
  )
}

function Line({ label, value, bold }) {
  const c = useTheme()
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
      <Text weight={bold ? 'bold' : 'regular'} color={bold ? c.text : c.mutedText}>{label}</Text>
      <Text size={bold ? 22 : 15} display={bold} weight="semibold" selectable>{value}</Text>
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

  const { unit, invoice, debt, entrance_light: light, history, bank } = data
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

  const breakdown = invoice && (
    <Card>
      <Text size={17} weight="black" accessibilityRole="header">Задаргаа</Text>
      {invoice.lines.map((l) => <Line key={l.name} label={l.name} value={money(l.amount)} />)}
      {invoice.paid > 0 && <Line label="Төлсөн" value={`−${money(invoice.paid)}`} />}
      {debt > 0 && <Line label="Өмнөх саруудын өр" value={money(debt)} />}
      <View style={{ height: 1, backgroundColor: c.line }} />
      <Line label="Энэ сард төлөх" value={money(Math.max(left, 0))} bold />
    </Card>
  )

  return (
    <View style={{ flex: 1 }}>
    <PageTitle back title="Төлбөр төлөх" sub={invoice ? `${month}-р сар · ${unit.code} тоот · ${monthDay(invoice.due_date)} хүртэл` : `${unit.code} тоот`} />
    <Screen onRefresh={reload} refreshing={loading}>
      {!paid && breakdown}

      {paid ? (
        <Card navy style={{ alignItems: 'center' }}>
          <LitWindow />
          <Text size={20} display color={c.white} style={{ textAlign: 'center' }}>Таны гэрэл асаалаа</Text>
          <Text color={c.link} style={{ textAlign: 'center' }}>Баярлалаа, {user.name}. {month}-р сарын төлбөр бүрэн төлөгдлөө.</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 18, backgroundColor: c.yellow }}>
            <MaterialIcons name="check" size={26} color={c.navy} />
            <Text size={24} display color={c.navy}>{money(invoice.amount)}</Text>
          </View>
          {data.starsAdded > 0 && <Text weight="black" color={c.yellow}>+{data.starsAdded} од авлаа! Одоо {data.stars} одтой</Text>}
          {data.starsAdded > 0 && <Button title="Миний өрөө" variant="ghost" small onPress={() => router.push('/room')} />}
        </Card>
      ) : invoice ? (
        <Card>
          <PayQR />
          <Text weight="black" style={{ textAlign: 'center' }}>Банкны апп-аараа QR уншуулна уу</Text>
          {bank && (
            <>
              <Text size={14} color={c.mutedText} style={{ textAlign: 'center' }}>эсвэл дансаар шилжүүлнэ үү</Text>
              <Line label="Банк" value={bank.name ?? '—'} />
              <Line label="Данс" value={bank.account} />
              <Line label="Хүлээн авагч" value={bank.receiver ?? '—'} />
              <Line label="Гүйлгээний утга" value={bank.reference} />
            </>
          )}
          {message ? <Notice tone="red">{message}</Notice> : null}
          <Button title={sending ? 'Бүртгэж байна…' : `Төлсөн гэж дуурайх (демо) · ${money(left)}`} variant="dark" onPress={payDemo} disabled={sending} />
        </Card>
      ) : (
        <Card>
          <Text weight="bold">Төлөх нэхэмжлэл алга</Text>
        </Card>
      )}

      {paid && breakdown}

      <Card>
        <ProgressBar value={light.units ? light.paid / light.units : 0} label={`Орцны ${light.units} айлын ${light.paid} нь төлж, цонх нь гэрэлтсэн`} />
      </Card>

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
    </View>
  )
}
