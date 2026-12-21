import { useState } from 'react'
import Badge from '../../components/UI/Badge'
import Button from '../../components/UI/Button'
import Card from '../../components/UI/Card'
import PageHeader from '../../components/UI/PageHeader'
import Pager from '../../components/UI/Pager'
import SearchInput from '../../components/UI/SearchInput'
import Table from '../../components/UI/Table'
import Tabs from '../../components/UI/Tabs'
import Toast from '../../components/UI/Toast'
import PayDrawer from '../../components/admin/PayDrawer'
import LiveBar from '../../components/admin/LiveBar'
import api from '../../api/client'
import useApi from '../../hooks/useApi'
import useTabParam from '../../hooks/useTabParam'
import { methodNames, money, monthDay, monthOf } from '../../utils/format'
import './styles/Invoices.css'

const statusInfo = {
  unpaid: { label: 'Төлөгдөөгүй', tone: 'gray' },
  partial: { label: 'Хэсэгчилсэн', tone: 'orange' },
  paid: { label: 'Төлөгдсөн', tone: 'green' },
  overdue: { label: 'Хугацаа хэтэрсэн', tone: 'red' },
}

const tabs = [
  { key: 'all', label: 'Бүгд' },
  { key: 'unpaid', label: 'Төлөгдөөгүй' },
  { key: 'partial', label: 'Хэсэгчилсэн' },
  { key: 'paid', label: 'Төлөгдсөн' },
  { key: 'overdue', label: 'Хэтэрсэн' },
  { key: 'debtors', label: 'Өр ихтэй' },
]

const invoiceColumns = [
  { label: 'Тоот' },
  { label: 'Оршин суугч' },
  { label: 'Сар' },
  { label: 'Дүн', align: 'right' },
  { label: 'Төлсөн', align: 'right' },
  { label: 'Үлдэгдэл', align: 'right' },
  { label: 'Төлөв' },
  { label: 'Сүүлийн төлбөр' },
  { label: 'Үйлдэл', align: 'right' },
]

const debtorColumns = [
  { label: 'Тоот' },
  { label: 'Орц / давхар' },
  { label: 'Өр', align: 'right' },
  { label: 'Хэтэрсэн' },
]

function lastLabel(p) {
  return p ? `${methodNames[p.method] ?? p.method} · ${monthDay(p.paid_at)}` : '—'
}

function toRow(inv) {
  return {
    id: inv.id,
    unit: inv.unit_code,
    name: inv.resident_name ?? '—',
    period: `${monthOf(inv.period)}-р сар`,
    total: inv.amount,
    paid: inv.paid,
    status: inv.status,
    last: lastLabel(inv.last_payment),
  }
}

export default function Invoices() {
  const [tab, setTab] = useTabParam('all')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [selected, setSelected] = useState(null)
  const [toast, setToast] = useState('')

  const q = query.trim() || undefined
  const status = tab === 'all' ? undefined : tab

  const { data: list, loading, error, reload } = useApi(
    tab === 'debtors' ? null : '/admin/invoices',
    { status, q, limit: size, offset: page * size },
    { fallback: { rows: [] }, delay: 300, live: ['invoices', 'payments'], cached: !q },
  )
  const rows = loading ? [] : list.rows.map(toRow)

  const { data: counts, reload: reloadCounts } = useApi('/admin/invoices/counts', { q }, { fallback: {}, delay: 300, live: ['invoices', 'payments'], cached: !q })

  const { data: debtors } = useApi('/admin/dashboard/debtors', { limit: 1000, q }, { fallback: [], delay: 300, live: ['invoices', 'payments'], cached: !q })

  const now = new Date()
  const tabCounts = { ...counts, debtors: debtors.length }
  const totalDebt = debtors.reduce((sum, d) => sum + d.debt, 0)

  async function applyPayment({ amount, method, note }) {
    const invoice = selected
    try {
      const payment = await api.post(`/admin/invoices/${invoice.id}/payments`, { amount, method, note })
      reload()
      reloadCounts()
      setToast(`${invoice.unit} тоотод ${money(payment.amount)} бүртгэгдлээ`)
    } catch (err) {
      setToast(err.message)
    }
    setSelected(null)
  }

  return (
    <div className="invoices">
      <LiveBar page="invoices" />
      <PageHeader sub={`${now.getFullYear()} оны ${now.getMonth() + 1}-р сар`} title="Нэхэмжлэл ба төлбөр" />

      <div className="inv-toolbar">
        <Tabs
          label="Төлөвөөр шүүх"
          items={tabs.map((t) => ({ ...t, count: tabCounts[t.key] }))}
          value={tab}
          onChange={(key) => { setTab(key); setPage(0) }}
        />
        <SearchInput value={query} onChange={(value) => { setQuery(value); setPage(0) }} placeholder="Тоот эсвэл нэрээр хайх" />
      </div>

      <Toast>{toast}</Toast>

      {tab === 'debtors' ? (
        <Card aria-label="Өр ихтэй тоотууд">
          <p className="inv-debtors-total">
            {debtors.length} тоот · нийт өр <strong>{money(totalDebt)}</strong>
          </p>
          <Table columns={debtorColumns} minWidth={460}>
            {debtors.map((d) => (
              <tr key={d.unit_id}>
                <td className="bold">{d.code}</td>
                <td>{d.entrance}-р орц, {d.floor} давхар</td>
                <td className="num bold">{money(d.debt)}</td>
                <td><Badge tone={d.months >= 2 ? 'red' : 'orange'}>{d.months} сар</Badge></td>
              </tr>
            ))}
          </Table>
          {debtors.length === 0 && <p className="inv-empty">Өртэй тоот алга</p>}
        </Card>
      ) : (
        <Card aria-label="Нэхэмжлэлийн жагсаалт">
          <Pager page={page} size={size} total={counts[tab]} onPage={setPage} onSize={setSize} />
          <Table columns={invoiceColumns} minWidth={820}>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="bold">{r.unit}</td>
                <td>{r.name}</td>
                <td className="dim">{r.period}</td>
                <td className="num">{money(r.total)}</td>
                <td className="num dim">{money(r.paid)}</td>
                <td className="num bold">{money(r.total - r.paid)}</td>
                <td><Badge tone={statusInfo[r.status].tone}>{statusInfo[r.status].label}</Badge></td>
                <td className="dim">{r.last}</td>
                <td className="num">
                  {r.status !== 'paid' && (
                    <Button size="small" onClick={() => { setSelected(r); setToast('') }}>Гараар бүртгэх</Button>
                  )}
                </td>
              </tr>
            ))}
          </Table>
          {error && <p className="inv-empty">{error}</p>}
          {!error && loading && <p className="inv-empty">Ачааллаж байна…</p>}
          {!error && !loading && rows.length === 0 && <p className="inv-empty">Тохирох нэхэмжлэл олдсонгүй</p>}
        </Card>
      )}

      {selected && <PayDrawer invoice={selected} onClose={() => setSelected(null)} onSave={applyPayment} />}
    </div>
  )
}
