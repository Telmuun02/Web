/**
 * Супер админ — Админууд ба эрх (/super/staff)
 * Өөрт харьяалагдах (admins.super_id) ажилтнуудын жагсаалт: албан тушаал, төлөв. Бүртгэлийг хаах/сэргээх
 * API: GET /api/super/admins, PATCH /api/super/admins/:id { active }
 */

import { useEffect, useState } from 'react'
import api from '../../api/client'
import PageHeader from '../../components/UI/PageHeader'
import Card from '../../components/UI/Card'
import Table from '../../components/UI/Table'
import Badge from '../../components/UI/Badge'
import Button from '../../components/UI/Button'
import { positionNames } from '../../utils/format'
import './styles/Super.css'

const columns = [
  { label: 'Нэр' },
  { label: 'Имэйл' },
  { label: 'Албан тушаал' },
  { label: 'Төлөв' },
  { label: 'Үйлдэл', width: 120 },
]

export default function SuperAdmins() {
  const [admins, setAdmins] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/super/admins').then(setAdmins).catch((err) => setError(err.message))
  }, [])

  async function toggle(admin) {
    setError('')
    try {
      const updated = await api.patch(`/super/admins/${admin.id}`, { active: !admin.active })
      setAdmins((list) => list.map((a) => (a.id === updated.id ? updated : a)))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="super">
      <PageHeader sub="Өөрт харьяалагдах ажилтнуудын бүртгэлийг хянана" title="Админууд ба эрх" />
      {error && <p role="alert">{error}</p>}

      <Card>
        <Table columns={columns}>
          {admins.map((a) => (
            <tr key={a.id}>
              <td className="bold">
                {a.name}
              </td>
              <td className="dim">{a.email}</td>
              <td>{positionNames[a.position] || a.position}</td>
              <td>
                <Badge tone={a.active ? 'green' : 'red'} small>{a.active ? 'Идэвхтэй' : 'Хаасан'}</Badge>
              </td>
              <td>
                <Button size="small" variant={a.active ? 'danger' : 'outline'} onClick={() => toggle(a)}>
                  {a.active ? 'Хаах' : 'Сэргээх'}
                </Button>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  )
}
