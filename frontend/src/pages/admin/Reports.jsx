/**
 * Тайлан — /admin/reports
 * Сарын санхүү: орлого, зарлагын бүтэц, төлөлт орцоор, зарлагын жагсаалт, татаж авах тайлан.
 * Зарлагын жагсаалт — GET /api/admin/expenses?period=, нэмэх POST, устгах DELETE /api/admin/expenses/:id (дарга, нягтлан)
 * Шилэн данс — "Оршин суугчдад нийтлэх": PUT / DELETE /api/admin/reports/:period/publish (зөвхөн дарга)
 * Татах тайланг frontend үүсгэнэ (utils/export): PDF — хэвлэх цонх → "Save as PDF", Excel — CSV.
 *   Сарын санхүү (PDF) — хуудсанд ачаалсан өгөгдөл
 *   Төлбөрийн бүртгэл (Excel) — GET /api/admin/invoices?period= (100-аар хуудаслаж бүгдийг)
 *   Өрийн жагсаалт (Excel) — GET /api/admin/dashboard/debtors?limit=
 *   Засварын хүсэлт (PDF) — GET /api/admin/requests?period=
 * pages(url, params) - хуудаслалттай API-аас бүх мөрийг татна
 * lastDay(period) - сарын сүүлийн өдөр, энэ сар бол өнөөдөр (зарлагын огнооны дээд хязгаар)
 * GET /api/admin/reports, useLive('reports')
 */

import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import FileDownloadOutlined from '@mui/icons-material/FileDownloadOutlined'
import Badge from '../../components/UI/Badge'
import Button from '../../components/UI/Button'
import Card from '../../components/UI/Card'
import Field from '../../components/UI/Field'
import PageHeader from '../../components/UI/PageHeader'
import ProgressBar from '../../components/UI/ProgressBar'
import StatCard from '../../components/UI/StatCard'
import Switch from '../../components/UI/Switch'
import Table from '../../components/UI/Table'
import LiveBar from '../../components/admin/LiveBar'
import useLive from '../../hooks/useLive'
import useApi from '../../hooks/useApi'
import api from '../../api/client'
import { expenseNames, million, money, monthDay, monthLabel } from '../../utils/format'
import { printReport, downloadCsv } from '../../utils/export'
import './styles/Reports.css'

const statusNames = { paid: 'Төлсөн', partial: 'Дутуу', unpaid: 'Төлөөгүй', overdue: 'Хэтэрсэн' }
const methodNames = { qpay: 'QPay', bank: 'Дансаар', cash: 'Бэлнээр', card: 'Картаар' }
const categoryNames = { plumbing: 'Сантехник', electrical: 'Цахилгаан', cleaning: 'Цэвэрлэгээ', elevator: 'Лифт', other: 'Бусад' }
const requestStatus = { open: 'Шинэ', in_progress: 'Хийгдэж байна', resolved: 'Шийдсэн', rejected: 'Татгалзсан' }

function dateTime(value) {
  const d = new Date(value)
  return `${d.toLocaleDateString('en-CA')} ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
}

async function pages(url, params) {
  const rows = []
  for (let offset = 0; offset !== null;) {
    const page = await api.get(url, { params: { ...params, limit: 100, offset } })
    rows.push(...page.rows)
    offset = page.next_offset
  }
  return rows
}

function lastDay(period) {
  const [year, month] = period.split('-').map(Number)
  const end = new Date(year, month, 0).toLocaleDateString('en-CA')
  const today = new Date().toLocaleDateString('en-CA')
  return end < today ? end : today
}

const expenseColumns = [
  { label: 'Огноо' },
  { label: 'Ангилал' },
  { label: 'Зарлага' },
  { label: 'Дүн', align: 'right' },
]

const columns = [
  { label: 'Тайлан' },
  { label: 'Хамрах хугацаа' },
  { label: 'Формат' },
  { label: 'Үйлдэл', align: 'right' },
]

export default function Reports() {
  const live = useLive('reports')
  const { user } = useOutletContext()
  const isChairman = user.position === 'chairman'
  const canEdit = isChairman || user.position === 'accountant'
  const [period, setPeriod] = useState(null)
  const [failed, setFailed] = useState('')
  const [form, setForm] = useState(null)

  const { data: report } = useApi('/admin/reports', { months: 4 }, { fallback: null, live: ['payments', 'invoices', 'expenses', 'requests', 'published_reports'] })

  const thisMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-01`
  const months = (report?.months ?? []).slice().reverse()
  const month = months.find((m) => m.period === period) ?? months.find((m) => m.period !== thisMonth) ?? months[0]
  const published = report?.published?.find((p) => p.period === month?.period)

  const { data: items, reload: reloadItems } = useApi(month ? '/admin/expenses' : null, { period: month?.period }, { fallback: [], live: ['expenses'] })

  const entrances = (report?.entrances ?? [])
    .filter((e) => e.period === month?.period)
    .map((e) => ({
      name: `${e.entrance}-р орц`,
      percent: e.units ? Math.round((e.paid_units / e.units) * 100) : 0,
    }))

  const expenses = (report?.expenses ?? [])
    .filter((x) => x.period === month?.period)
    .map((x) => ({ name: expenseNames[x.category] ?? x.category, amount: x.amount }))
    .sort((a, b) => b.amount - a.amount)
  const total = expenses.reduce((sum, x) => sum + x.amount, 0)

  const largest = expenses[0]
  const percent = month?.billed ? Math.round((month.collected / month.billed) * 100) : 0
  const label = month ? monthLabel(month.period) : '—'
  const today = new Date().toLocaleDateString('en-CA')

  const stats = [
    month
      ? { label: 'Орлого', value: `${million(month.collected)} сая₮`, note: `Нэхэмжилсний ${percent}%` }
      : { label: 'Орлого', value: '—', note: 'Нэхэмжлэл алга' },
    month
      ? { label: 'Зарлага', value: `${million(total)} сая₮`, note: `Орлогоос ${million(Math.abs(month.collected - total))} сая₮ ${month.collected >= total ? 'бага' : 'их'}` }
      : { label: 'Зарлага', value: '—' },
    report
      ? { label: 'Нөөц сан', value: `${million(report.reserve.balance)} сая₮`, note: 'Нийт цугласан − нийт зарлага', tone: 'dark' }
      : { label: 'Нөөц сан', value: '—', tone: 'dark' },
    report
      ? { label: 'Хуримтлагдсан өр', value: `${million(report.overdue.debt)} сая₮`, note: `${report.overdue.units} тоот`, tone: 'bad' }
      : { label: 'Хуримтлагдсан өр', value: '—', tone: 'bad' },
  ]

  function printFinance() {
    return printReport('Сарын санхүүгийн тайлан', label, [
      {
        title: 'Хураангуй',
        columns: ['Үзүүлэлт', 'Дүн'],
        rows: [
          ['Нэхэмжилсэн', money(month.billed)],
          ['Цугласан', `${money(month.collected)} (${percent}%)`],
          ['Зарлага', money(total)],
          [`Нөөц сан (${today})`, money(report.reserve.balance)],
          [`Хуримтлагдсан өр (${today})`, `${money(report.overdue.debt)} · ${report.overdue.units} тоот`],
        ],
      },
      { title: 'Зарлагын бүтэц', columns: ['Ангилал', 'Дүн'], rows: [...expenses.map((x) => [x.name, money(x.amount)]), ['Нийт', money(total)]] },
      { title: 'Төлөлт орцоор', columns: ['Орц', 'Төлсөн'], rows: entrances.map((e) => [e.name, `${e.percent}%`]) },
    ])
  }

  async function exportPayments() {
    const rows = (await pages('/admin/invoices', { period: month.period })).filter((r) => r.period === month.period)
    downloadCsv(`Төлбөрийн бүртгэл ${month.period.slice(0, 7)}`,
      ['Тоот', 'Оршин суугч', 'Нэхэмжилсэн', 'Төлсөн', 'Үлдэгдэл', 'Төлөв', 'Сүүлд төлсөн', 'Хэлбэр'],
      rows.map((r) => [`${r.unit_code} тоот`, r.resident_name, r.amount, r.paid, r.amount - r.paid, statusNames[r.status] ?? r.status,
        r.last_payment ? dateTime(r.last_payment.paid_at) : '', methodNames[r.last_payment?.method] ?? '']))
  }

  async function exportDebtors() {
    const rows = await api.get('/admin/dashboard/debtors', { params: { limit: 1000 } })
    downloadCsv(`Өрийн жагсаалт ${today}`,
      ['Тоот', 'Орц', 'Давхар', 'Оршин суугч', 'Хэтэрсэн сар', 'Өр'],
      rows.map((r) => [`${r.code} тоот`, r.entrance, r.floor, r.name, r.months, r.debt]))
  }

  function printRequests() {
    return printReport('Засварын хүсэлтийн тайлан', label, pages('/admin/requests', { period: month.period }).then((rows) => [
      {
        title: 'Ангиллаар',
        columns: ['Ангилал', 'Хүсэлт', 'Шийдсэн'],
        rows: Object.entries(categoryNames).map(([key, name]) => {
          const list = rows.filter((r) => r.category === key)
          return [name, list.length, list.filter((r) => r.status === 'resolved').length]
        }),
      },
      {
        title: `Бүх хүсэлт (${rows.length})`,
        columns: ['Огноо', 'Тоот', 'Ангилал', 'Гарчиг', 'Төлөв', 'Хариуцагч'],
        rows: rows.map((r) => [dateTime(r.created_at), r.unit_code ?? '—', categoryNames[r.category] ?? r.category, r.title,
          requestStatus[r.status] ?? r.status, r.assigned_name ?? '—']),
      },
    ]))
  }

  async function attempt(run) {
    setFailed('')
    try {
      await run()
    } catch (err) {
      setFailed(err.message)
    }
  }

  function togglePublish(on) {
    const url = `/admin/reports/${month.period}/publish`
    attempt(() => (on ? api.put(url) : api.delete(url)))
  }

  function toggleForm() {
    setForm(form ? null : { category: 'repair', title: '', amount: '', spent_at: lastDay(month.period) })
  }

  function addExpense(e) {
    e.preventDefault()
    attempt(async () => {
      await api.post('/admin/expenses', { ...form, amount: Number(form.amount) })
      setForm({ ...form, title: '', amount: '' })
      reloadItems()
    })
  }

  function removeExpense(id) {
    attempt(async () => {
      await api.delete(`/admin/expenses/${id}`)
      reloadItems()
    })
  }

  const docs = [
    { name: 'Сарын санхүүгийн тайлан', hint: 'Орлого, зарлага, нөөц сан', period: label, format: 'PDF', run: printFinance },
    { name: 'Төлбөрийн бүртгэл', hint: 'Тоот бүрийн нэхэмжлэл, төлөлт', period: label, format: 'Excel', run: exportPayments },
    { name: 'Өрийн жагсаалт', hint: 'Хугацаа хэтэрсэн тоотууд', period: `${today} байдлаар`, format: 'Excel', run: exportDebtors },
    { name: 'Засварын хүсэлтийн тайлан', hint: 'Ангилал, төлөв, хариуцагч', period: label, format: 'PDF', run: printRequests },
  ]

  return (
    <div className="reports">

      <LiveBar stats={live.stats} events={live.events} />

      <PageHeader sub="Сарын санхүү, шилэн данс" title="Тайлан">
        <label className="reports-month">
          <span>Сар</span>
          <select value={month?.period ?? ''} onChange={(e) => { setPeriod(e.target.value); setForm(null) }}>
            {months.map((m) => <option key={m.period} value={m.period}>{monthLabel(m.period)}{m.period === thisMonth ? ' (энэ сар)' : ''}</option>)}
          </select>
        </label>

        <Button variant="dark" disabled={!month} onClick={() => attempt(printFinance)}>
          <FileDownloadOutlined sx={{ fontSize: 18 }} /> PDF татах
        </Button>
      </PageHeader>

      {failed && <p role="alert">{failed}</p>}

      <div className="reports-stats">
        {stats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="reports-columns">
        <Card
          title="Зарлагын бүтэц"
          sub={largest ? `Нийт ${million(total)} сая₮ · хамгийн том нь ${largest.name.toLowerCase()}` : 'Энэ сард зарлага бүртгэгдээгүй'}
          className="reports-expenses"
        >
          {expenses.map((x) => (
            <div key={x.name} className="reports-expense">
              <span>{x.name}</span>
              <ProgressBar value={(x.amount / largest.amount) * 100} size={12} />
              <b>{million(x.amount)} сая</b>
            </div>
          ))}
        </Card>

        <Card title="Төлөлт орцоор" sub={month ? `${Number(month.period.split('-')[1])}-р сарын нэхэмжлэлийн төлөлт` : 'Нэхэмжлэлийн төлөлт'} className="reports-entrances">
          {entrances.length === 0 && <span className="dim">Энэ сард нэхэмжлэл алга</span>}
          {entrances.map((e) => (
            <div key={e.name} className="reports-entrance">
              <div className="reports-entrance-head">
                <span>{e.name}</span>
                <b>{e.percent}%</b>
              </div>
              <ProgressBar value={e.percent} color="var(--yellow)" size={12} />
            </div>
          ))}

          <Switch
            label="Оршин суугчдад нийтлэх"
            hint={published
              ? `Шилэн дансанд харагдана · ${published.published_by_name ?? 'СӨХ-ийн дарга'} ${monthDay(published.published_at)}`
              : isChairman ? 'Зөвхөн ажилтнууд харна' : 'Зөвхөн СӨХ-ийн дарга нийтэлнэ'}
            checked={Boolean(published)}
            disabled={!isChairman || !month}
            onChange={togglePublish}
          />
        </Card>
      </div>

      <Card
        title="Зарлагын жагсаалт"
        sub={`${items.length} зарлага · нийт ${money(items.reduce((sum, x) => sum + x.amount, 0))}`}
        action={canEdit && month && <Button size="small" variant={form ? undefined : 'dark'} onClick={toggleForm} aria-expanded={Boolean(form)}>{form ? 'Болих' : '+ Зарлага нэмэх'}</Button>}
      >
        {form && (
          <form className="reports-add" onSubmit={addExpense} aria-label="Зарлага нэмэх">
            <Field label="Ангилал">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {Object.entries(expenseNames).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
            </Field>
            <Field label="Зарлага" className="wide">
              <input required maxLength={120} placeholder="Жишээ: 2-р орцны хаалга засвар" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="Дүн (₮)">
              <input type="number" required min="1" step="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </Field>
            <Field label="Огноо">
              <input type="date" required min={month.period} max={lastDay(month.period)} value={form.spent_at} onChange={(e) => setForm({ ...form, spent_at: e.target.value })} />
            </Field>
            <Button type="submit" variant="dark">Нэмэх</Button>
          </form>
        )}

        {items.length === 0 ? <span className="dim">Энэ сард зарлага бүртгэгдээгүй</span> : (
          <Table columns={canEdit ? [...expenseColumns, { label: '' }] : expenseColumns} minWidth={560}>
            {items.map((x) => (
              <tr key={x.id}>
                <td className="dim">{monthDay(x.spent_at)}</td>
                <td>{expenseNames[x.category] ?? x.category}</td>
                <td>{x.title}</td>
                <td className="num">{money(x.amount)}</td>
                {canEdit && (
                  <td className="num">
                    <Button size="small" onClick={() => removeExpense(x.id)} aria-label={`${x.title} устгах`}>Устгах</Button>
                  </td>
                )}
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title="Татаж авах тайлан">
        <Table columns={columns} minWidth={600}>
          {docs.map((d) => (
            <tr key={d.name}>
              <td>
                <span className="reports-doc">
                  <b>{d.name}</b>
                  <span>{d.hint}</span>
                </span>
              </td>
              <td className="dim">{d.period}</td>
              <td><Badge>{d.format}</Badge></td>
              <td className="num">
                <Button size="small" disabled={!month} onClick={() => attempt(d.run)}>Татах</Button>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  )
}
