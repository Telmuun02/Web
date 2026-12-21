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
import { t, ts } from '../../i18n'
import './styles/Invoices.css'

const statusInfo = {
  unpaid: { label: t('Төлөгдөөгүй'), tone: 'gray' },
  partial: { label: t('Хэсэгчилсэн'), tone: 'orange' },
  paid: { label: t('Төлөгдсөн'), tone: 'green' },
  overdue: { label: t('Хугацаа хэтэрсэн'), tone: 'red' },
}

const tabs = [
  { key: 'all', label: t('Бүгд') },
  { key: 'unpaid', label: t('Төлөгдөөгүй') },
  { key: 'partial', label: t('Хэсэгчилсэн') },
  { key: 'paid', label: t('Төлөгдсөн') },
  { key: 'overdue', label: t('Хэтэрсэн') },
  { key: 'debtors', label: t('Өр ихтэй') },
]

const invoiceColumns = [
  { label: t('Тоот') },
  { label: t('Оршин суугч') },
  { label: t('Сар') },
  { label: t('Дүн'), align: 'right' },
  { label: t('Төлсөн'), align: 'right' },
  { label: t('Үлдэгдэл'), align: 'right' },
  { label: t('Төлөв') },
  { label: t('Сүүлийн төлбөр') },
  { label: t('Үйлдэл'), align: 'right' },
]

const debtorColumns = [
  { label: t('Тоот') },
  { label: t('Орц / давхар') },
  { label: t('Өр'), align: 'right' },
  { label: t('Хэтэрсэн') },
]

function lastLabel(p) {
  return p ? `${methodNames[p.method] ?? p.method} · ${monthDay(p.paid_at)}` : '—'
}

function toRow(inv) {
  return {
    id: inv.id,
    unit: inv.unit_code,
    name: ts(inv.resident_name) ?? '—',
    period: t('{0}-р сар', monthOf(inv.period)),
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
      setToast(t('{0} тоотод {1} бүртгэгдлээ', invoice.unit, money(payment.amount)))
    } catch (err) {
      setToast(err.message)
    }
    setSelected(null)
  }

  return (
    <div className="invoices">
      <LiveBar page="invoices" />
      <PageHeader sub={t('{0} оны {1}-р сар', now.getFullYear(), now.getMonth() + 1)} title={t('Нэхэмжлэл ба төлбөр')} />

      <div className="inv-toolbar">
        <Tabs
          label={t('Төлөвөөр шүүх')}
          items={tabs.map((t) => ({ ...t, count: tabCounts[t.key] }))}
          value={tab}
          onChange={(key) => { setTab(key); setPage(0) }}
        />
        <SearchInput value={query} onChange={(value) => { setQuery(value); setPage(0) }} placeholder={t('Тоот эсвэл нэрээр хайх')} />
      </div>

      <Toast>{toast}</Toast>

      {tab === 'debtors' ? (
        <Card aria-label={t('Өр ихтэй тоотууд')}>
          <p className="inv-debtors-total">
            {t('{0} тоот · нийт өр', debtors.length)}{' '}<strong>{money(totalDebt)}</strong>
          </p>
          <Table columns={debtorColumns} minWidth={460}>
            {debtors.map((d) => (
              <tr key={d.unit_id}>
                <td className="bold">{d.code}</td>
                <td>{t('{0}-р орц, {1} давхар', d.entrance, d.floor)}</td>
                <td className="num bold">{money(d.debt)}</td>
                <td><Badge tone={d.months >= 2 ? 'red' : 'orange'}>{t('{0} сар', d.months)}</Badge></td>
              </tr>
            ))}
          </Table>
          {debtors.length === 0 && <p className="inv-empty">{t('Өртэй тоот алга')}</p>}
        </Card>
      ) : (
        <Card aria-label={t('Нэхэмжлэлийн жагсаалт')}>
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
                    <Button size="small" onClick={() => { setSelected(r); setToast('') }}>{t('Гараар бүртгэх')}</Button>
                  )}
                </td>
              </tr>
            ))}
          </Table>
          {error && <p className="inv-empty">{error}</p>}
          {!error && loading && <p className="inv-empty">{t('Ачааллаж байна…')}</p>}
          {!error && !loading && rows.length === 0 && <p className="inv-empty">{t('Тохирох нэхэмжлэл олдсонгүй')}</p>}
        </Card>
      )}

      {selected && <PayDrawer invoice={selected} onClose={() => setSelected(null)} onSave={applyPayment} />}
    </div>
  )
}
