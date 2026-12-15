import { useState } from 'react'
import PageHeader from '../../components/UI/PageHeader'
import Card from '../../components/UI/Card'
import Table from '../../components/UI/Table'
import Badge from '../../components/UI/Badge'
import Segmented from '../../components/UI/Segmented'
import useApi from '../../hooks/useApi'
import { dateTime } from '../../utils/format'
import './styles/Super.css'

const types = {
  payment: { label: 'Төлбөр', tone: 'green' },
  announcement: { label: 'Зарлал', tone: 'navy' },
  poll: { label: 'Санал хураалт', tone: 'orange' },
}

const columns = [
  { label: 'Цаг', width: 120 },
  { label: 'Ажилтан', width: 180 },
  { label: 'Үйлдэл' },
  { label: 'Төрөл', width: 140 },
]

export default function SuperAudit() {
  const [admin, setAdmin] = useState('all')
  const { data: admins } = useApi('/super/admins', null, { fallback: [] })
  const { data: rows, loading, error } = useApi('/super/audit', admin === 'all' ? null : { admin }, { fallback: [] })

  const options = [{ value: 'all', label: 'Бүгд' }, ...admins.map((a) => ({ value: String(a.id), label: a.name }))]

  return (
    <div className="super">
      <PageHeader sub="Ажилтан бүрийн бүртгэсэн төлбөр, зарлал, санал хураалт" title="Үйлдлийн бүртгэл" />
      {error && <p role="alert">{error}</p>}

      <Segmented label="Ажилтан" variant="pills" options={options} value={admin} onChange={setAdmin} />

      <Card title={loading ? 'Бүртгэл' : `${rows.length} бүртгэл`}>
        {loading && <p className="super-empty" role="status">Уншиж байна…</p>}
        {!loading && rows.length === 0 && <p className="super-empty">Бүртгэл байхгүй.</p>}
        {rows.length > 0 && (
          <Table columns={columns}>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="dim">{dateTime(r.at)}</td>
                <td className="bold">{r.who}</td>
                <td>{r.what}</td>
                <td><Badge tone={types[r.type].tone} small>{types[r.type].label}</Badge></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  )
}
