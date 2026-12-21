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
import './styles/Units.css'

const columns = [
  { label: 'Тоот' },
  { label: 'Оршин суугч' },
  { label: 'Талбай', align: 'right' },
  { label: 'Гишүүд', align: 'right' },
  { label: 'Апп' },
  { label: 'Үлдэгдэл', align: 'right' },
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
  const tabs = [{ key: 'all', label: 'Бүгд' }, ...entranceNumbers.map((n) => ({ key: String(n), label: `${n}-р орц` }))]
  const newEntrance = (entranceNumbers.at(-1) ?? 0) + 1
  const nextNo = units.reduce((max, u) => Math.max(max, Number(u.code.split('-')[1]) || 0), 0) + 1
  const suggested = unitForm && `${unitForm.entrance}-${String(nextNo).padStart(2, '0')}`

  const withApp = units.filter((u) => u.residents > 0).length
  const stats = [
    { label: 'Оршин суугч', value: units.reduce((sum, u) => sum + u.residents, 0) },
    { label: 'Апп-д бүртгэлтэй тоот', value: withApp, suffix: `/ ${units.length}` },
    { label: 'Өртэй тоот', value: units.filter((u) => u.debt > 0).length },
    { label: 'Хоосон тоот', value: units.length - withApp },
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
    if (!window.confirm(`${reg.phone} бүртгэлийг устгах уу?`)) return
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
    if (!window.confirm(`${p.phone} дугаарыг ${sel.code} тоотоос хасах уу? Энэ утсаар нэвтрэх боломжгүй болно.`)) return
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
      return `${code} тоот нэмэгдлээ`
    })
  }

  return (
    <div className="units">
      <LiveBar page="units" />

      <PageHeader sub={`${entranceNumbers.length} орц · ${units.length} тоот`} title="Тоот ба оршин суугч">
        <Button onClick={() => downloadCsv('Утасны загвар', ['Тоот', 'Утас'], units.map((u) => [`${u.code} тоот`, '']))}>
          <FileDownloadOutlined sx={{ fontSize: 18 }} /> Загвар
        </Button>
        <Button as="label">
          <FileUploadOutlined sx={{ fontSize: 18 }} /> Excel-ээс оруулах
          <input type="file" accept=".csv,text/csv" hidden onChange={importCsv} />
        </Button>
      </PageHeader>

      <Toast>
        {imported.result && `${imported.result.added} утас нэмэгдлээ · ${imported.result.linked} бүртгэл холбогдлоо · ${imported.result.skipped} өмнө нь бүртгэлтэй`}
      </Toast>
      {imported.error && <p className="units-phone-error" role="alert">{imported.error}</p>}
      {imported.result?.errors.length > 0 && (
        <ul className="units-phone-error units-import-errors" role="alert">
          {imported.result.errors.map((e) => <li key={e.line}>{e.line}-р мөр: {e.unit || '—'} · {e.phone || '—'} — {e.error}</li>)}
        </ul>
      )}

      {pending.length > 0 && (
        <Card as="details" className="units-pending">
          <summary>Холбогдоогүй бүртгэл · {pending.length}</summary>
          <span className="units-muted">Утсаараа бүртгүүлсэн хүмүүс. Тоотыг нь шалгаад холбоно уу, танихгүй бол устгана.</span>
          {pending.map((reg) => (
            <form key={reg.id} className="units-pending-row" onSubmit={(e) => linkRegistration(e, reg)}>
              <span className="units-pending-phone">
                <strong>{reg.phone}</strong>
                <span className="units-muted">{new Date(reg.created_at).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}</span>
              </span>
              <label className="visually-hidden" htmlFor={`unit-${reg.id}`}>{reg.phone} дугаарыг холбох тоот</label>
              <select id={`unit-${reg.id}`} name="unit" required defaultValue="">
                <option value="" disabled>Тоот сонгох…</option>
                {units.map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}
              </select>
              <Button type="submit" variant="dark" disabled={linkState.busy}>Холбох</Button>
              <Button type="button" variant="danger" disabled={linkState.busy} onClick={() => rejectRegistration(reg)}>Устгах</Button>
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
          <Tabs label="Орцоор шүүх" items={tabs} value={tab} onChange={(t) => { setTab(t); setPageNo(0) }} />
          <Button variant="dark" onClick={toggleUnitForm} aria-expanded={Boolean(unitForm)}>
            <AddOutlined sx={{ fontSize: 18 }} /> Тоот нэмэх
          </Button>
        </div>
        <SearchInput value={query} onChange={(v) => { setQuery(v); setPageNo(0) }} placeholder="Тоот эсвэл нэрээр хайх" />
      </div>

      {unitForm && (
        <Card as="form" className="units-add" onSubmit={addUnit} aria-label="Тоот нэмэх">
          <Field label="Орц">
            <select value={unitForm.entrance} onChange={(e) => setUnitForm({ ...unitForm, entrance: e.target.value, code: '' })}>
              {entranceNumbers.map((n) => <option key={n} value={n}>{n}-р орц</option>)}
              <option value={newEntrance}>{newEntrance}-р орц (шинэ)</option>
            </select>
          </Field>
          <Field label="Тоот">
            <input value={unitForm.code} placeholder={suggested} onChange={(e) => setUnitForm({ ...unitForm, code: e.target.value })} />
          </Field>
          <Field label="Давхар">
            <input type="number" min="1" required value={unitForm.floor} onChange={(e) => setUnitForm({ ...unitForm, floor: e.target.value })} />
          </Field>
          <Field label="Талбай (м²)">
            <input type="number" min="1" step="0.1" required value={unitForm.area} onChange={(e) => setUnitForm({ ...unitForm, area: e.target.value })} />
          </Field>
          <div className="units-add-actions">
            <Button onClick={toggleUnitForm}>Болих</Button>
            <Button type="submit" variant="dark" disabled={unitState.busy}>Нэмэх</Button>
          </div>
          {unitState.error && <p className="units-phone-error" role="alert">{unitState.error}</p>}
          <Toast>{unitState.done}</Toast>
        </Card>
      )}

      <div className="units-columns">
        <Card className="units-list" aria-label="Тоотын жагсаалт">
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
                  <td><span className="units-owner">{u.name ?? '—'}</span></td>
                  <td className="num dim">{u.area_m2 ? `${Number(u.area_m2)} м²` : '—'}</td>
                  <td className="num">{u.residents}</td>
                  <td>
                    <span className={u.residents ? 'units-app ok' : 'units-app'}>
                      {u.residents ? 'Бүртгэлтэй' : 'Урилга хүлээж буй'}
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
          {!error && loading && <p className="units-empty">Ачааллаж байна…</p>}
          {!error && !loading && rows.length === 0 && <p className="units-empty">Тохирох тоот олдсонгүй</p>}
        </Card>

        {sel && (
          <Card as="aside" className="units-detail" aria-labelledby="unit-title">
            <div className="units-detail-head">
              <span className="units-muted">
                {sel.entrance}-р орц · {sel.floor ? `${sel.floor} давхар · ` : ''}{sel.area_m2 ? `${Number(sel.area_m2)} м²` : ''}
              </span>
              <h2 id="unit-title">{sel.code} тоот</h2>
            </div>

            <div>
              <span className="units-subtitle">Бүртгэлтэй утас · {people.length}</span>
              {people.map((p) => (
                <ListItem
                  key={p.id}
                  title={p.phone}
                  hint={p.activated ? 'Идэвхжсэн — апп-д нэвтэрдэг' : 'Хүлээгдэж байна — утсаараа бүртгүүлээгүй'}
                >
                  <button type="button" className="units-phone-remove" aria-label={`${p.phone} дугаарыг хасах`} onClick={() => removePhone(p)} disabled={phoneState.busy}>
                    <CloseOutlined sx={{ fontSize: 18 }} />
                  </button>
                </ListItem>
              ))}
              {people.length === 0 && <p className="units-muted">Утас бүртгээгүй — оршин суугч нэвтэрч чадахгүй</p>}

              <form className="units-phone-add" onSubmit={addPhone}>
                <label className="visually-hidden" htmlFor="new-phone">Шинэ утасны дугаар</label>
                <input id="new-phone" name="phone" inputMode="tel" placeholder="99112233" maxLength={15} required />
                <Button type="submit" variant="dark" disabled={phoneState.busy}>
                  <AddOutlined sx={{ fontSize: 18 }} /> Утас нэмэх
                </Button>
              </form>
              {phoneState.error && <p className="units-phone-error" role="alert">{phoneState.error}</p>}
            </div>

            <div className="units-balance">
              <span className="units-balance-text">
                <span className="units-muted">Үлдэгдэл</span>
                <span className={`units-balance-value ${debtTone(sel.debt)}`}>
                  {sel.debt ? money(sel.debt) : 'Өргүй'}
                </span>
              </span>
              <Link to="/admin/invoices" className="units-link">Нэхэмжлэл харах →</Link>
            </div>

            <span className="units-note">Нэг тоот — нэг бүртгэл. Бүртгэсэн утас бүрээр оршин суугч 144773 руу SMS илгээж баталгаажуулаад нэвтэрнэ.</span>
          </Card>
        )}
      </div>
    </div>
  )
}
