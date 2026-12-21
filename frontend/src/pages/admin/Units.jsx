import { useState } from 'react'
import { Link } from 'react-router-dom'
import AddOutlined from '@mui/icons-material/AddOutlined'
import CloseOutlined from '@mui/icons-material/CloseOutlined'
import FileDownloadOutlined from '@mui/icons-material/FileDownloadOutlined'
import FileUploadOutlined from '@mui/icons-material/FileUploadOutlined'
import Button from '../../components/UI/Button'
import Card from '../../components/UI/Card'
import Field from '../../components/UI/Field'
import ListItem from '../../components/UI/ListItem'
import PageHeader from '../../components/UI/PageHeader'
import Pager from '../../components/UI/Pager'
import SearchInput from '../../components/UI/SearchInput'
import StatCard from '../../components/UI/StatCard'
import Table from '../../components/UI/Table'
import Tabs from '../../components/UI/Tabs'
import Toast from '../../components/UI/Toast'
import LiveBar from '../../components/admin/LiveBar'
import api from '../../api/client'
import { downloadCsv } from '../../utils/export'
import { money } from '../../utils/format'
import useApi from '../../hooks/useApi'
import useTabParam from '../../hooks/useTabParam'
import { t, ts } from '../../i18n'
import './styles/Units.css'

const columns = [
  { label: t('Тоот') },
  { label: t('Оршин суугч') },
  { label: t('Талбай'), align: 'right' },
  { label: t('Гишүүд'), align: 'right' },
  { label: t('Апп') },
  { label: t('Үлдэгдэл'), align: 'right' },
]

const bigDebt = 170000

function debtTone(debt) {
  if (debt >= bigDebt) return 'bad'
  return debt ? '' : 'ok'
}

async function run(setState, action) {
  setState({ error: '', busy: true })
  try {
    setState({ error: '', busy: false, done: await action() })
  } catch (err) {
    setState({ error: err.message, busy: false })
  }
}

export default function Units() {
  const [tab, setTab] = useTabParam('all')
  const [query, setQuery] = useState('')
  const [pageNo, setPageNo] = useState(0)
  const [size, setSize] = useState(10)
  const [selId, setSelId] = useState(null)
  const [linkState, setLinkState] = useState({})
  const [phoneState, setPhoneState] = useState({})
  const [unitState, setUnitState] = useState({})
  const [unitForm, setUnitForm] = useState(null)
  const [imported, setImported] = useState({ result: null, error: '' })

  const { data: units, loading, error } = useApi('/admin/units', null, { fallback: [], live: ['units', 'users', 'invoices', 'payments'] })
  const { data: pending, reload: reloadPending } = useApi('/admin/units/pending', null, { fallback: [], live: ['users'] })

  const q = query.trim().toLowerCase()
  const rows = units.filter((u) =>
    (tab === 'all' || String(u.entrance) === tab) &&
    (!q || `${u.code} ${u.name ?? ''}`.toLowerCase().includes(q)))
  const page = Math.min(pageNo, Math.max(0, Math.ceil(rows.length / size) - 1))
  const shown = rows.slice(page * size, (page + 1) * size)
  const sel = shown.find((u) => u.id === selId) ?? shown[0]

  const { data: detail, reload: reloadDetail } = useApi(sel ? `/admin/units/${sel.id}` : null, null, { fallback: null, live: ['units', 'users', 'invoices', 'payments'] })
  const people = detail && detail.id === sel?.id ? detail.residents : []

  const entranceNumbers = [...new Set(units.map((u) => u.entrance))].sort((a, b) => a - b)
  const tabs = [{ key: 'all', label: t('Бүгд') }, ...entranceNumbers.map((n) => ({ key: String(n), label: t('{0}-р орц', n) }))]
  const newEntrance = (entranceNumbers.at(-1) ?? 0) + 1
  const nextNo = units.reduce((max, u) => Math.max(max, Number(u.code.split('-')[1]) || 0), 0) + 1
  const suggested = unitForm && `${unitForm.entrance}-${String(nextNo).padStart(2, '0')}`

  const withApp = units.filter((u) => u.residents > 0).length
  const stats = [
    { label: t('Оршин суугч'), value: units.reduce((sum, u) => sum + u.residents, 0) },
    { label: t('Апп-д бүртгэлтэй тоот'), value: withApp, suffix: `/ ${units.length}` },
    { label: t('Өртэй тоот'), value: units.filter((u) => u.debt > 0).length },
    { label: t('Хоосон тоот'), value: units.length - withApp },
  ]

  function linkRegistration(e, reg) {
    e.preventDefault()
    const unitId = Number(new FormData(e.currentTarget).get('unit'))
    run(setLinkState, async () => {
      await api.post(`/admin/units/pending/${reg.id}`, { unitId })
      reloadPending()
    })
  }

  function rejectRegistration(reg) {
    if (!window.confirm(t('{0} бүртгэлийг устгах уу?', reg.phone))) return
    run(setLinkState, async () => {
      await api.delete(`/admin/units/pending/${reg.id}`)
      reloadPending()
    })
  }

  function addPhone(e) {
    e.preventDefault()
    const form = e.currentTarget
    run(setPhoneState, async () => {
      await api.post(`/admin/units/${sel.id}/phones`, { phone: new FormData(form).get('phone') })
      form.reset()
      reloadDetail()
    })
  }

  function removePhone(p) {
    if (!window.confirm(t('{0} дугаарыг {1} тоотоос хасах уу? Энэ утсаар нэвтрэх боломжгүй болно.', p.phone, sel.code))) return
    run(setPhoneState, async () => {
      await api.delete(`/admin/units/${sel.id}/phones/${p.id}`)
      reloadDetail()
    })
  }

  async function importCsv(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    const rows = (await file.text()).split(/\r?\n/)
      .map((line, i) => {
        const [unit, phone] = line.split(/[,;\t]/).map((c) => c.replace(/^"|"$/g, '').trim())
        return { line: i + 1, unit, phone }
      })
      .filter((r) => /\d/.test(r.phone ?? ''))
    try {
      setImported({ result: await api.post('/admin/units/phones/import', { rows }), error: '' })
    } catch (err) {
      setImported({ result: null, error: err.message })
    }
  }

  function toggleUnitForm() {
    setUnitForm(unitForm ? null : { entrance: tab === 'all' ? String(entranceNumbers.at(-1) ?? 1) : tab, code: '', floor: '1', area: '' })
    setUnitState({})
  }

  function addUnit(e) {
    e.preventDefault()
    const code = unitForm.code.trim() || suggested
    run(setUnitState, async () => {
      await api.post('/admin/units', { entrance: Number(unitForm.entrance), code, floor: Number(unitForm.floor), area_m2: Number(unitForm.area) })
      setUnitForm({ ...unitForm, code: '' })
      return t('{0} тоот нэмэгдлээ', code)
    })
  }

  return (
    <div className="units">
      <LiveBar page="units" />

      <PageHeader sub={t('{0} орц · {1} тоот', entranceNumbers.length, units.length)} title={t('Тоот ба оршин суугч')}>
        <Button onClick={() => downloadCsv(t('Утасны загвар'), [t('Тоот'), t('Утас')], units.map((u) => [t('{0} тоот', u.code), '']))}>
          <FileDownloadOutlined sx={{ fontSize: 18 }} />{' '}{t('Загвар')}
        </Button>
        <Button as="label">
          <FileUploadOutlined sx={{ fontSize: 18 }} />{' '}{t('Excel-ээс оруулах')}
          <input type="file" accept=".csv,text/csv" hidden onChange={importCsv} />
        </Button>
      </PageHeader>

      <Toast>
        {imported.result && t('{0} утас нэмэгдлээ · {1} бүртгэл холбогдлоо · {2} өмнө нь бүртгэлтэй', imported.result.added, imported.result.linked, imported.result.skipped)}
      </Toast>
      {imported.error && <p className="units-phone-error" role="alert">{imported.error}</p>}
      {imported.result?.errors.length > 0 && (
        <ul className="units-phone-error units-import-errors" role="alert">
          {imported.result.errors.map((e) => <li key={e.line}>{t('{0}-р мөр: {1} · {2} — {3}', e.line, e.unit || '—', e.phone || '—', ts(e.error))}</li>)}
        </ul>
      )}

      {pending.length > 0 && (
        <Card as="details" className="units-pending">
          <summary>{t('Холбогдоогүй бүртгэл · {0}', pending.length)}</summary>
          <span className="units-muted">{t('Утсаараа бүртгүүлсэн хүмүүс. Тоотыг нь шалгаад холбоно уу, танихгүй бол устгана.')}</span>
          {pending.map((reg) => (
            <form key={reg.id} className="units-pending-row" onSubmit={(e) => linkRegistration(e, reg)}>
              <span className="units-pending-phone">
                <strong>{reg.phone}</strong>
                <span className="units-muted">{new Date(reg.created_at).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}</span>
              </span>
              <label className="visually-hidden" htmlFor={`unit-${reg.id}`}>{t('{0} дугаарыг холбох тоот', reg.phone)}</label>
              <select id={`unit-${reg.id}`} name="unit" required defaultValue="">
                <option value="" disabled>{t('Тоот сонгох…')}</option>
                {units.map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}
              </select>
              <Button type="submit" variant="dark" disabled={linkState.busy}>{t('Холбох')}</Button>
              <Button type="button" variant="danger" disabled={linkState.busy} onClick={() => rejectRegistration(reg)}>{t('Устгах')}</Button>
            </form>
          ))}
          {linkState.error && <p className="units-phone-error" role="alert">{linkState.error}</p>}
        </Card>
      )}

      <div className="units-stats">
        {stats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="units-toolbar">
        <div className="units-filter">
          <Tabs label={t('Орцоор шүүх')} items={tabs} value={tab} onChange={(t) => { setTab(t); setPageNo(0) }} />
          <Button variant="dark" onClick={toggleUnitForm} aria-expanded={Boolean(unitForm)}>
            <AddOutlined sx={{ fontSize: 18 }} />{' '}{t('Тоот нэмэх')}
          </Button>
        </div>
        <SearchInput value={query} onChange={(v) => { setQuery(v); setPageNo(0) }} placeholder={t('Тоот эсвэл нэрээр хайх')} />
      </div>

      {unitForm && (
        <Card as="form" className="units-add" onSubmit={addUnit} aria-label={t('Тоот нэмэх')}>
          <Field label={t('Орц')}>
            <select value={unitForm.entrance} onChange={(e) => setUnitForm({ ...unitForm, entrance: e.target.value, code: '' })}>
              {entranceNumbers.map((n) => <option key={n} value={n}>{t('{0}-р орц', n)}</option>)}
              <option value={newEntrance}>{t('{0}-р орц (шинэ)', newEntrance)}</option>
            </select>
          </Field>
          <Field label={t('Тоот')}>
            <input value={unitForm.code} placeholder={suggested} onChange={(e) => setUnitForm({ ...unitForm, code: e.target.value })} />
          </Field>
          <Field label={t('Давхар')}>
            <input type="number" min="1" required value={unitForm.floor} onChange={(e) => setUnitForm({ ...unitForm, floor: e.target.value })} />
          </Field>
          <Field label={t('Талбай (м²)')}>
            <input type="number" min="1" step="0.1" required value={unitForm.area} onChange={(e) => setUnitForm({ ...unitForm, area: e.target.value })} />
          </Field>
          <div className="units-add-actions">
            <Button onClick={toggleUnitForm}>{t('Болих')}</Button>
            <Button type="submit" variant="dark" disabled={unitState.busy}>{t('Нэмэх')}</Button>
          </div>
          {unitState.error && <p className="units-phone-error" role="alert">{unitState.error}</p>}
          <Toast>{unitState.done}</Toast>
        </Card>
      )}

      <div className="units-columns">
        <Card className="units-list" aria-label={t('Тоотын жагсаалт')}>
          <Pager page={page} size={size} total={rows.length} onPage={setPageNo} onSize={setSize} />
          <Table columns={columns} minWidth={620}>
            {shown.map((u) => {
              const selected = u.id === sel?.id
              return (
                <tr key={u.id} className={selected ? 'units-row selected' : 'units-row'} onClick={() => setSelId(u.id)}>
                  <td>
                    <button type="button" className="units-code" aria-pressed={selected}>
                      {u.code}
                    </button>
                  </td>
                  <td><span className="units-owner">{ts(u.name) ?? '—'}</span></td>
                  <td className="num dim">{u.area_m2 ? t('{0} м²', Number(u.area_m2)) : '—'}</td>
                  <td className="num">{u.residents}</td>
                  <td>
                    <span className={u.residents ? 'units-app ok' : 'units-app'}>
                      {u.residents ? t('Бүртгэлтэй') : t('Урилга хүлээж буй')}
                    </span>
                  </td>
                  <td className={u.debt >= bigDebt ? 'num units-debt bad' : 'num units-debt'}>
                    {u.debt ? money(u.debt) : '—'}
                  </td>
                </tr>
              )
            })}
          </Table>
          {error && <p className="units-empty">{error}</p>}
          {!error && loading && <p className="units-empty">{t('Ачааллаж байна…')}</p>}
          {!error && !loading && rows.length === 0 && <p className="units-empty">{t('Тохирох тоот олдсонгүй')}</p>}
        </Card>

        {sel && (
          <Card as="aside" className="units-detail" aria-labelledby="unit-title">
            <div className="units-detail-head">
              <span className="units-muted">
                {t('{0}-р орц · {1}{2}', sel.entrance, sel.floor ? `${t('{0} давхар ·', sel.floor)} ` : '', sel.area_m2 ? t('{0} м²', Number(sel.area_m2)) : '')}
              </span>
              <h2 id="unit-title">{t('{0} тоот', sel.code)}</h2>
            </div>

            <div>
              <span className="units-subtitle">{t('Бүртгэлтэй утас · {0}', people.length)}</span>
              {people.map((p) => (
                <ListItem
                  key={p.id}
                  title={p.phone}
                  hint={p.activated ? t('Идэвхжсэн — апп-д нэвтэрдэг') : t('Хүлээгдэж байна — утсаараа бүртгүүлээгүй')}
                >
                  <button type="button" className="units-phone-remove" aria-label={t('{0} дугаарыг хасах', p.phone)} onClick={() => removePhone(p)} disabled={phoneState.busy}>
                    <CloseOutlined sx={{ fontSize: 18 }} />
                  </button>
                </ListItem>
              ))}
              {people.length === 0 && <p className="units-muted">{t('Утас бүртгээгүй — оршин суугч нэвтэрч чадахгүй')}</p>}

              <form className="units-phone-add" onSubmit={addPhone}>
                <label className="visually-hidden" htmlFor="new-phone">{t('Шинэ утасны дугаар')}</label>
                <input id="new-phone" name="phone" inputMode="tel" placeholder="99112233" maxLength={15} required />
                <Button type="submit" variant="dark" disabled={phoneState.busy}>
                  <AddOutlined sx={{ fontSize: 18 }} />{' '}{t('Утас нэмэх')}
                </Button>
              </form>
              {phoneState.error && <p className="units-phone-error" role="alert">{phoneState.error}</p>}
            </div>

            <div className="units-balance">
              <span className="units-balance-text">
                <span className="units-muted">{t('Үлдэгдэл')}</span>
                <span className={`units-balance-value ${debtTone(sel.debt)}`}>
                  {sel.debt ? money(sel.debt) : t('Өргүй')}
                </span>
              </span>
              <Link to="/admin/invoices" className="units-link">{t('Нэхэмжлэл харах →')}</Link>
            </div>

            <span className="units-note">{t('Нэг тоот — нэг бүртгэл. Бүртгэсэн утас бүрээр оршин суугч 144773 руу SMS илгээж баталгаажуулаад нэвтэрнэ.')}</span>
          </Card>
        )}
      </div>
    </div>
  )
}
