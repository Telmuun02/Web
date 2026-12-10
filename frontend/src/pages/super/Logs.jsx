/**
 * Супер админ — Серверийн лог (/super/logs)
 * lib/logger.js-ийн info, warn, error мөрүүд (logs хүснэгт), шинээс нь 300.
 * Зөвхөн өөрийн болон өөрт харьяалагдах ажилтнуудын (admins.super_id) лог, мөн оршин суугчийн үйлдэл (хүсэлт, төлбөр, санал) — мөр бүрт нэр (нэргүй хүсэлт бол "—").
 * Ачаалж байхад "Уншиж байна…", мөр байхгүй бол "Лог байхгүй" гэж харуулна
 * Түвшин, хэсэг (module), текстээр шүүнэ. "Цэвэрлэх" — бүх логийг устгана (асуугаад)
 * API: GET /api/super/logs?level=&module=&q=, DELETE /api/super/logs
 */

import { useCallback, useEffect, useState } from 'react'
import api from '../../api/client'
import PageHeader from '../../components/UI/PageHeader'
import Card from '../../components/UI/Card'
import Table from '../../components/UI/Table'
import Badge from '../../components/UI/Badge'
import Button from '../../components/UI/Button'
import Segmented from '../../components/UI/Segmented'
import Field from '../../components/UI/Field'
import SearchInput from '../../components/UI/SearchInput'
import { dateTime } from '../../utils/format'
import './styles/Super.css'

const levels = [
  { value: '', label: 'Бүгд' },
  { value: 'info', label: 'Info' },
  { value: 'warn', label: 'Warn' },
  { value: 'error', label: 'Error' },
]

const tones = { info: 'gray', warn: 'orange', error: 'red', fatal: 'red' }

const columns = [
  { label: 'Цаг', width: 110 },
  { label: 'Түвшин', width: 80 },
  { label: 'Хэн', width: 140 },
  { label: 'Хэсэг', width: 120 },
  { label: 'Мессеж' },
  { label: 'Дэлгэрэнгүй' },
]

export default function SuperLogs() {
  const [level, setLevel] = useState('')
  const [module, setModule] = useState('')
  const [q, setQ] = useState('')
  const [data, setData] = useState({ rows: [], modules: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    const params = new URLSearchParams({ level, module, q })
    setLoading(true)
    return api.get(`/super/logs?${params}`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [level, module, q])

  useEffect(() => {
    const timer = setTimeout(load, 300)
    return () => clearTimeout(timer)
  }, [load])

  async function clear() {
    if (!window.confirm('Бүх логийг устгах уу? Буцаах боломжгүй.')) return
    setError('')
    try {
      await api.delete('/super/logs')
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="super">
      <PageHeader sub="Серверийн бүртгэл: нэвтрэлт, алдаа, эрхгүй хандалт…" title="Лог">
        <Button onClick={load}>Шинэчлэх</Button>
        <Button variant="danger" onClick={clear}>Цэвэрлэх</Button>
      </PageHeader>
      {error && <p role="alert">{error}</p>}

      <div className="super-filters">
        <Segmented label="Түвшин" variant="pills" options={levels} value={level} onChange={setLevel} />
        <Field className="super-log-module">
          <select aria-label="Хэсэг" value={module} onChange={(e) => setModule(e.target.value)}>
            <option value="">Бүх хэсэг</option>
            {data.modules.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
        <SearchInput value={q} onChange={setQ} placeholder="Мессеж, IP, id-аар хайх" />
      </div>

      <Card title={loading ? 'Лог' : `${data.rows.length} мөр`}>
        {loading && <p className="super-empty" role="status">Уншиж байна…</p>}
        {!loading && data.rows.length === 0 && <p className="super-empty">Лог байхгүй.</p>}
        {!loading && data.rows.length > 0 && <Table columns={columns} minWidth={1000}>
          {data.rows.map((r) => (
            <tr key={r.id}>
              <td className="dim">{dateTime(r.at)}</td>
              <td><Badge tone={tones[r.level] || 'gray'} small>{r.level}</Badge></td>
              <td>{r.admin || '—'}</td>
              <td className="dim">{r.module}</td>
              <td className="bold">{r.msg}</td>
              <td><span className="super-log-data">{r.data}</span></td>
            </tr>
          ))}
        </Table>}
      </Card>
    </div>
  )
}
