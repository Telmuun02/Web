/**
 * Супер админ — Үйлдлийн бүртгэл (/super/audit)
 * Ажилтнуудын сүүлийн 100 үйлдэл (төлбөр, зарлал, санал хураалт), ажилтнаар шүүнэ.
 * Ачаалж байхад "Уншиж байна…", үйлдэл байхгүй бол "Бүртгэл байхгүй" гэж харуулна
 * API: GET /api/super/admins (шүүлтүүрийн нэрс), GET /api/super/audit?admin=:id
 */

import { useEffect, useState } from 'react'
import api from '../../api/client'
import PageHeader from '../../components/UI/PageHeader'
import Card from '../../components/UI/Card'
import Table from '../../components/UI/Table'
import Badge from '../../components/UI/Badge'
import Segmented from '../../components/UI/Segmented'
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
  const [admins, setAdmins] = useState([])
  const [admin, setAdmin] = useState('all')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/super/admins').then(setAdmins).catch((err) => setError(err.message))
  }, [])

  useEffect(() => {
    const query = admin === 'all' ? '' : `?admin=${admin}`
    api.get(`/super/audit${query}`)
      .then(setRows)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [admin])

  function pick(value) {
    if (value === admin) return
    setLoading(true)
    setAdmin(value)
  }

  const options = [{ value: 'all', label: 'Бүгд' }].concat(admins.map((a) => ({ value: String(a.id), label: a.name })))

  return (
    <div className="super">
      <PageHeader sub="Ажилтан бүрийн бүртгэсэн төлбөр, зарлал, санал хураалт" title="Үйлдлийн бүртгэл" />
      {error && <p role="alert">{error}</p>}

      <Segmented label="Ажилтан" variant="pills" options={options} value={admin} onChange={pick} />

      <Card title={loading ? 'Бүртгэл' : `${rows.length} бүртгэл`}>
        {loading && <p className="super-empty" role="status">Уншиж байна…</p>}
        {!loading && rows.length === 0 && <p className="super-empty">Бүртгэл байхгүй.</p>}
        {!loading && rows.length > 0 && <Table columns={columns}>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="dim">{dateTime(r.at)}</td>
              <td className="bold">{r.who}</td>
              <td>{r.what}</td>
              <td><Badge tone={types[r.type].tone} small>{types[r.type].label}</Badge></td>
            </tr>
          ))}
        </Table>}
      </Card>
    </div>
  )
}
