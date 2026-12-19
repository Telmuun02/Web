import { useEffect, useState } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { useTableChange } from '../../lib/realtime'
import { money, monthDay, monthOf } from '../../lib/format'
import { invoiceStatus, methods } from '../../lib/labels'
import { AppBar, BottomSheet, Button, Card, FilterPills, Notice, Pill, ProgressBar, Screen, Segmented, Text, TextField } from '../../components/UI'

const statusTabs = ['all', 'overdue', 'unpaid', 'partial', 'paid']

export default function Invoices() {
  const c = useTheme()
  const counts = useApi('/admin/invoices/counts', ['invoices', 'payments'])
  const summary = useApi('/admin/dashboard', ['invoices', 'payments']).data
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')
  const [list, setList] = useState({ rows: [], next: null, error: '', loading: true })
  const [open, setOpen] = useState(null)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('cash')
  const [message, setMessage] = useState('')

  async function load(offset = 0) {
    const params = new URLSearchParams({ offset: String(offset) })
    if (status !== 'all') params.set('status', status)
    if (q.trim()) params.set('q', q.trim())
    setList((l) => ({ ...l, loading: true }))
    try {
      const res = await api.get(`/admin/invoices?${params}`)
      setList((l) => ({ rows: offset ? [...l.rows, ...res.rows] : res.rows, next: res.has_more ? res.next_offset : null, error: '', loading: false }))
    } catch (err) {
      setList((l) => ({ ...l, error: err.message, loading: false }))
    }
  }

  useEffect(() => {
    const t = setTimeout(() => load(0), 300)
    return () => clearTimeout(t)
  }, [status, q])

  useTableChange(['invoices', 'payments'], () => load(0))

  function start(inv) {
    setOpen(inv)
    setAmount(String(inv.amount - inv.paid))
    setMethod('cash')
    setMessage('')
  }

  async function pay() {
    try {
      await api.post(`/admin/invoices/${open.id}/payments`, { amount: Number(amount), method })
      setOpen(null)
      load(0)
      counts.reload()
    } catch (err) {
      setMessage(err.message)
    }
  }

  const options = statusTabs.map((s) => ({ value: s, label: s === 'all' ? 'Бүгд' : invoiceStatus[s].label, count: counts.data?.[s] }))

  const month = summary?.month
  const paidPart = month?.units ? month.paidUnits / month.units : 0

  return (
    <View style={{ flex: 1 }}>
      <AppBar title="Нэхэмжлэл ба төлбөр" sub={`${new Date().getMonth() + 1}-р сар`} />
      <Screen onRefresh={() => load(0)} refreshing={false}>
        {summary && (
          <Card navy>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text size={13} color={c.link}>Сарын төлөлт</Text>
                <Text size={24} display color={c.yellow}>{Math.round(paidPart * 100)}%</Text>
                <Text size={13} color={c.link}>{month.paidUnits}/{month.units} тоот</Text>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text size={13} color={c.link}>Өнөөдөр орсон</Text>
                <Text size={18} display color={c.white}>{money(summary.today.amount)}</Text>
                <Text size={13} color={c.link}>{summary.today.count} төлбөр</Text>
              </View>
            </View>
            <ProgressBar navy value={paidPart} />
          </Card>
        )}
        <TextField value={q} onChangeText={setQ} placeholder="Тоот эсвэл нэрээр хайх" autoCapitalize="none" />
        <FilterPills label="Төлөв" options={options} value={status} onChange={setStatus} />
        {list.error ? <Notice tone="red">{list.error}</Notice> : null}
        {list.loading && <ActivityIndicator color={c.mutedText} accessibilityLabel="Ачааллаж байна" />}
        {!list.loading && list.rows.length === 0 && <Text color={c.mutedText} style={{ textAlign: 'center' }}>Тохирох нэхэмжлэл олдсонгүй</Text>}
        {list.rows.map((inv) => (
          <Card key={inv.id} style={{ gap: 10, padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text size={16} weight="black">{inv.unit_code} · {inv.resident_name ?? '—'}</Text>
                <Text size={13} color={c.mutedText}>{monthOf(inv.period)}-р сар · {monthDay(inv.due_date)} хүртэл</Text>
              </View>
              <Pill tone={invoiceStatus[inv.status].tone} label={invoiceStatus[inv.status].label} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View>
                <Text size={12} color={c.mutedText}>Үлдэгдэл</Text>
                <Text size={18} weight="black">{money(inv.amount - inv.paid)}</Text>
              </View>
              {inv.status !== 'paid' && <Button title="Төлбөр бүртгэх" variant="outline" small onPress={() => start(inv)} />}
            </View>
          </Card>
        ))}
        {list.next != null && <Button title="Цааш үзэх" variant="outline" small onPress={() => load(list.next)} disabled={list.loading} />}
      </Screen>

      <BottomSheet visible={Boolean(open)} title={open ? `${open.unit_code} · төлбөр бүртгэх` : ''} onClose={() => setOpen(null)}>
        {open && (
          <>
            <Text color={c.mutedText}>{monthOf(open.period)}-р сар · нийт {money(open.amount)} · төлсөн {money(open.paid)}</Text>
            <TextField label="Дүн (₮)" value={amount} onChangeText={setAmount} keyboardType="number-pad" />
            <Segmented label="Хэлбэр" options={Object.entries(methods).map(([value, label]) => ({ value, label }))} value={method} onChange={setMethod} />
            {message ? <Notice tone="red">{message}</Notice> : null}
            <Button title="Бүртгэх" onPress={pay} disabled={!(Number(amount) > 0)} />
          </>
        )}
      </BottomSheet>
    </View>
  )
}
