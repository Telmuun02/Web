/**
 * Төлбөр (нэхэмжлэл) — /admin/invoices (вэбийн admin/Invoices.jsx, дизайны AdminPhoneInvoices)
 * Төлөвөөр шүүх (тоотой), тоот/нэрээр хайх, 30-аар хуудаслана ("Цааш үзэх").
 * Мөр дээр дарвал төлбөр бүртгэх цонх: дүн (анхдагч үлдэгдэл), хэлбэр.
 * GET /api/admin/invoices?status=&q=&offset= → { rows, has_more, next_offset }; GET /api/admin/invoices/counts
 * POST /api/admin/invoices/:id/payments { amount, method }
 *
 * load(offset) - жагсаалт татна (0 бол шинээр, бусад үед араас нь залгана); pay() - төлбөр бүртгэнэ
 * Нэхэмжлэл, төлбөр өөрчлөгдөхөд (realtime) жагсаалтыг эхнээс нь дахин татна
 */
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { useTableChange } from '../../lib/realtime'
import { money, monthDay, monthOf } from '../../lib/format'
import { invoiceStatus, methods } from '../../lib/labels'
import { BottomSheet, Button, Card, FilterPills, MenuRow, Notice, Pill, Screen, Segmented, Text, TextField } from '../../components/UI'

const statusTabs = ['all', 'overdue', 'unpaid', 'partial', 'paid']

export default function Invoices() {
  const c = useTheme()
  const counts = useApi('/admin/invoices/counts', ['invoices', 'payments'])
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

  return (
    <>
      <Screen onRefresh={() => load(0)} refreshing={list.loading}>
        <TextField value={q} onChangeText={setQ} placeholder="Тоот эсвэл нэрээр хайх" autoCapitalize="none" />
        <FilterPills label="Төлөв" options={options} value={status} onChange={setStatus} />
        {list.error ? <Notice tone="red">{list.error}</Notice> : null}
        <Card>
          {!list.loading && list.rows.length === 0 && <Text color={c.mutedText}>Нэхэмжлэл алга</Text>}
          {list.rows.map((inv, i) => (
            <View key={inv.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <MenuRow
                  first={i === 0}
                  label={`${inv.unit_code} · ${money(inv.amount - inv.paid)}`}
                  sub={`${monthOf(inv.period)}-р сар · ${inv.resident_name} · ${monthDay(inv.due_date)} хүртэл`}
                  right={null}
                  onPress={inv.status === 'paid' ? undefined : () => start(inv)}
                />
              </View>
              <Pill tone={invoiceStatus[inv.status].tone} label={invoiceStatus[inv.status].label} />
            </View>
          ))}
        </Card>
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
    </>
  )
}
