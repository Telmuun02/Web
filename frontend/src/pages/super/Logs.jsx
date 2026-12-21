import { useState } from 'react'
import api from '../../api/client'
import PageHeader from '../../components/UI/PageHeader'
import Card from '../../components/UI/Card'
import Table from '../../components/UI/Table'
import Badge from '../../components/UI/Badge'
import Button from '../../components/UI/Button'
import Segmented from '../../components/UI/Segmented'
import Field from '../../components/UI/Field'
import SearchInput from '../../components/UI/SearchInput'
import useApi from '../../hooks/useApi'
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
  const { data, loading, error, reload } = useApi('/super/logs', { level, module, q }, { fallback: { rows: [], modules: [] }, delay: 300, cached: !q })
  const [clearError, setClearError] = useState('')

  async function clear() {
    if (!window.confirm('Бүх логийг устгах уу? Буцаах боломжгүй.')) return
    setClearError('')
    try {
      await api.delete('/super/logs')
      reload()
    } catch (err) {
      setClearError(err.message)
    }
  }

  return (
    <div className="super">
      <PageHeader sub="Серверийн бүртгэл: нэвтрэлт, алдаа, эрхгүй хандалт…" title="Лог">
        <Button onClick={reload}>Шинэчлэх</Button>
        <Button variant="danger" onClick={clear}>Цэвэрлэх</Button>
      </PageHeader>
      {(error || clearError) && <p role="alert">{error || clearError}</p>}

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
        {data.rows.length > 0 && (
          <Table columns={columns} minWidth={1000}>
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
          </Table>
        )}
      </Card>
    </div>
  )
}
