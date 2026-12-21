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
import useApi from '../../hooks/useApi'
import api from '../../api/client'
import { categoryNames, expenseNames, methodNames, million, money, monthDay, monthLabel } from '../../utils/format'
import { printReport, downloadCsv } from '../../utils/export'
import { t, ts } from '../../i18n'
import './styles/Reports.css'

const statusNames = { paid: t('Төлсөн'), partial: t('Дутуу'), unpaid: t('Төлөөгүй'), overdue: t('Хэтэрсэн') }
const requestStatus = { open: t('Шинэ'), in_progress: t('Хийгдэж байна'), resolved: t('Шийдсэн'), rejected: t('Татгалзсан') }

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
  { label: t('Огноо') },
  { label: t('Ангилал') },
  { label: t('Зарлага') },
  { label: t('Дүн'), align: 'right' },
]

const columns = [
  { label: t('Тайлан') },
  { label: t('Хамрах хугацаа') },
  { label: t('Формат') },
  { label: t('Үйлдэл'), align: 'right' },
]

export default function Reports() {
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
      name: t('{0}-р орц', e.entrance),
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
      ? { label: t('Орлого'), value: t('{0} сая₮', million(month.collected)), note: t('Нэхэмжилсний {0}%', percent) }
      : { label: t('Орлого'), value: '—', note: t('Нэхэмжлэл алга') },
    month
      ? { label: t('Зарлага'), value: t('{0} сая₮', million(total)), note: t('Орлогоос {0} сая₮ {1}', million(Math.abs(month.collected - total)), month.collected >= total ? t('бага') : t('их')) }
      : { label: t('Зарлага'), value: '—' },
    report
      ? { label: t('Нөөц сан'), value: t('{0} сая₮', million(report.reserve.balance)), note: t('Нийт цугласан − нийт зарлага'), tone: 'dark' }
      : { label: t('Нөөц сан'), value: '—', tone: 'dark' },
    report
      ? { label: t('Хуримтлагдсан өр'), value: t('{0} сая₮', million(report.overdue.debt)), note: t('{0} тоот', report.overdue.units), tone: 'bad' }
      : { label: t('Хуримтлагдсан өр'), value: '—', tone: 'bad' },
  ]

  function printFinance() {
    return printReport(t('Сарын санхүүгийн тайлан'), label, [
      {
        title: t('Хураангуй'),
        columns: [t('Үзүүлэлт'), t('Дүн')],
        rows: [
          [t('Нэхэмжилсэн'), money(month.billed)],
          [t('Цугласан'), `${money(month.collected)} (${percent}%)`],
          [t('Зарлага'), money(total)],
          [t('Нөөц сан ({0})', today), money(report.reserve.balance)],
          [t('Хуримтлагдсан өр ({0})', today), t('{0} · {1} тоот', money(report.overdue.debt), report.overdue.units)],
        ],
      },
      { title: t('Зарлагын бүтэц'), columns: [t('Ангилал'), t('Дүн')], rows: [...expenses.map((x) => [x.name, money(x.amount)]), [t('Нийт'), money(total)]] },
      { title: t('Төлөлт орцоор'), columns: [t('Орц'), t('Төлсөн')], rows: entrances.map((e) => [e.name, `${e.percent}%`]) },
    ])
  }

  async function exportPayments() {
    const rows = (await pages('/admin/invoices', { period: month.period })).filter((r) => r.period === month.period)
    downloadCsv(t('Төлбөрийн бүртгэл {0}', month.period.slice(0, 7)),
      [t('Тоот'), t('Оршин суугч'), t('Нэхэмжилсэн'), t('Төлсөн'), t('Үлдэгдэл'), t('Төлөв'), t('Сүүлд төлсөн'), t('Хэлбэр')],
      rows.map((r) => [t('{0} тоот', r.unit_code), ts(r.resident_name), r.amount, r.paid, r.amount - r.paid, statusNames[r.status] ?? r.status,
        r.last_payment ? dateTime(r.last_payment.paid_at) : '', methodNames[r.last_payment?.method] ?? '']))
  }

  async function exportDebtors() {
    const rows = await api.get('/admin/dashboard/debtors', { params: { limit: 1000 } })
    downloadCsv(t('Өрийн жагсаалт {0}', today),
      [t('Тоот'), t('Орц'), t('Давхар'), t('Оршин суугч'), t('Хэтэрсэн сар'), t('Өр')],
      rows.map((r) => [t('{0} тоот', r.code), r.entrance, r.floor, ts(r.name), r.months, r.debt]))
  }

  function printRequests() {
    return printReport(t('Засварын хүсэлтийн тайлан'), label, pages('/admin/requests', { period: month.period }).then((rows) => [
      {
        title: t('Ангиллаар'),
        columns: [t('Ангилал'), t('Хүсэлт'), t('Шийдсэн')],
        rows: Object.entries(categoryNames).map(([key, name]) => {
          const list = rows.filter((r) => r.category === key)
          return [name, list.length, list.filter((r) => r.status === 'resolved').length]
        }),
      },
      {
        title: t('Бүх хүсэлт ({0})', rows.length),
        columns: [t('Огноо'), t('Тоот'), t('Ангилал'), t('Гарчиг'), t('Төлөв'), t('Хариуцагч')],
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
    { name: t('Сарын санхүүгийн тайлан'), hint: t('Орлого, зарлага, нөөц сан'), period: label, format: 'PDF', run: printFinance },
    { name: t('Төлбөрийн бүртгэл'), hint: t('Тоот бүрийн нэхэмжлэл, төлөлт'), period: label, format: 'Excel', run: exportPayments },
    { name: t('Өрийн жагсаалт'), hint: t('Хугацаа хэтэрсэн тоотууд'), period: t('{0} байдлаар', today), format: 'Excel', run: exportDebtors },
    { name: t('Засварын хүсэлтийн тайлан'), hint: t('Ангилал, төлөв, хариуцагч'), period: label, format: 'PDF', run: printRequests },
  ]

  return (
    <div className="reports">
      <LiveBar page="reports" />

      <PageHeader sub={t('Сарын санхүү, шилэн данс')} title={t('Тайлан')}>
        <label className="reports-month">
          <span>{t('Сар')}</span>
          <select value={month?.period ?? ''} onChange={(e) => { setPeriod(e.target.value); setForm(null) }}>
            {months.map((m) => <option key={m.period} value={m.period}>{monthLabel(m.period)}{m.period === thisMonth ? ` ${t('(энэ сар)')}` : ''}</option>)}
          </select>
        </label>

        <Button variant="dark" disabled={!month} onClick={() => attempt(printFinance)}>
          <FileDownloadOutlined sx={{ fontSize: 18 }} />{' '}{t('PDF татах')}
        </Button>
      </PageHeader>

      {failed && <p role="alert">{failed}</p>}

      <div className="reports-stats">
        {stats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="reports-columns">
        <Card
          title={t('Зарлагын бүтэц')}
          sub={largest ? t('Нийт {0} сая₮ · хамгийн том нь {1}', million(total), largest.name.toLowerCase()) : t('Энэ сард зарлага бүртгэгдээгүй')}
          className="reports-expenses"
        >
          {expenses.map((x) => (
            <div key={x.name} className="reports-expense">
              <span>{x.name}</span>
              <ProgressBar value={(x.amount / largest.amount) * 100} size={12} />
              <b>{t('{0} сая', million(x.amount))}</b>
            </div>
          ))}
        </Card>

        <Card title={t('Төлөлт орцоор')} sub={month ? t('{0}-р сарын нэхэмжлэлийн төлөлт', Number(month.period.split('-')[1])) : t('Нэхэмжлэлийн төлөлт')} className="reports-entrances">
          {entrances.length === 0 && <span className="dim">{t('Энэ сард нэхэмжлэл алга')}</span>}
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
            label={t('Оршин суугчдад нийтлэх')}
            hint={published
              ? t('Шилэн дансанд харагдана · {0} {1}', published.published_by_name ?? t('СӨХ-ийн дарга'), monthDay(published.published_at))
              : isChairman ? t('Зөвхөн ажилтнууд харна') : t('Зөвхөн СӨХ-ийн дарга нийтэлнэ')}
            checked={Boolean(published)}
            disabled={!isChairman || !month}
            onChange={togglePublish}
          />
        </Card>
      </div>

      <Card
        title={t('Зарлагын жагсаалт')}
        sub={t('{0} зарлага · нийт {1}', items.length, money(items.reduce((sum, x) => sum + x.amount, 0)))}
        action={canEdit && month && <Button size="small" variant={form ? undefined : 'dark'} onClick={toggleForm} aria-expanded={Boolean(form)}>{form ? t('Болих') : t('+ Зарлага нэмэх')}</Button>}
      >
        {form && (
          <form className="reports-add" onSubmit={addExpense} aria-label={t('Зарлага нэмэх')}>
            <Field label={t('Ангилал')}>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {Object.entries(expenseNames).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
            </Field>
            <Field label={t('Зарлага')} className="wide">
              <input required maxLength={120} placeholder={t('Жишээ: 2-р орцны хаалга засвар')} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label={t('Дүн (₮)')}>
              <input type="number" required min="1" step="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </Field>
            <Field label={t('Огноо')}>
              <input type="date" required min={month.period} max={lastDay(month.period)} value={form.spent_at} onChange={(e) => setForm({ ...form, spent_at: e.target.value })} />
            </Field>
            <Button type="submit" variant="dark">{t('Нэмэх')}</Button>
          </form>
        )}

        {items.length === 0 ? <span className="dim">{t('Энэ сард зарлага бүртгэгдээгүй')}</span> : (
          <Table columns={canEdit ? [...expenseColumns, { label: '' }] : expenseColumns} minWidth={560}>
            {items.map((x) => (
              <tr key={x.id}>
                <td className="dim">{monthDay(x.spent_at)}</td>
                <td>{expenseNames[x.category] ?? x.category}</td>
                <td>{x.title}</td>
                <td className="num">{money(x.amount)}</td>
                {canEdit && (
                  <td className="num">
                    <Button size="small" onClick={() => removeExpense(x.id)} aria-label={t('{0} устгах', x.title)}>{t('Устгах')}</Button>
                  </td>
                )}
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title={t('Татаж авах тайлан')}>
        <Table columns={columns} minWidth={600}>
          {docs.map((d) => (
            <tr key={d.name}>
              <td>
                <span className="reports-doc">
                  <b>{ts(d.name)}</b>
                  <span>{d.hint}</span>
                </span>
              </td>
              <td className="dim">{d.period}</td>
              <td><Badge>{d.format}</Badge></td>
              <td className="num">
                <Button size="small" disabled={!month} onClick={() => attempt(d.run)}>{t('Татах')}</Button>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  )
}
