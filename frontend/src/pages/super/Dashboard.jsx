/**
 * Супер админ — Хяналтын самбар (/super)
 * Өөрт харьяалагдах ажилтнуудын тоо (нийт, идэвхтэй, хаасан), сүүлийн 10 үйлдэл, ажилтан бүрийн энэ сарын үйлдэл.
 * Үйлдэл = бүртгэсэн төлбөр, нийтэлсэн зарлал, үүсгэсэн санал хураалт
 * API: GET /api/super/dashboard
 */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import PageHeader from '../../components/UI/PageHeader'
import Card from '../../components/UI/Card'
import StatCard from '../../components/UI/StatCard'
import ListItem from '../../components/UI/ListItem'
import Button from '../../components/UI/Button'
import { positionNames, dateTime } from '../../utils/format'
import './styles/Super.css'

export default function SuperDashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/super/dashboard').then(setData).catch((err) => setError(err.message))
  }, [])

  if (error) return <p role="alert">{error}</p>
  if (!data) return null

  const { counts, team, recent } = data

  return (
    <div className="super">
      <PageHeader sub="Өөрийн ажилтнуудын үйлдлийг хянана" title="Хяналтын самбар">
        <Button as={Link} to="/super/audit">Бүх бүртгэл</Button>
        <Button as={Link} to="/super/staff" variant="primary">Админууд</Button>
      </PageHeader>

      <div className="super-stats">
        <StatCard label="Нийт ажилтан" value={counts.total} tone="dark" />
        <StatCard label="Идэвхтэй" value={counts.active} />
        <StatCard label="Хаасан" value={counts.blocked} tone={counts.blocked ? 'bad' : undefined} />
      </div>

      <div className="super-columns">
        <Card title="Сүүлийн үйлдэл" action={<Link to="/super/audit">Бүгдийг харах ›</Link>}>
          {recent.length === 0 && <p>Үйлдэл алга.</p>}
          {recent.map((r) => (
            <ListItem key={r.id} title={r.who} hint={r.what}>
              <span className="super-time">{dateTime(r.at)}</span>
            </ListItem>
          ))}
        </Card>

        <Card title="Энэ сарын үйлдэл" sub="Идэвхтэй ажилтан бүрээр">
          {team.map((a) => (
            <ListItem key={a.id} title={a.name} hint={positionNames[a.position] || a.position}>
              <span className="super-time">{a.month} үйлдэл</span>
            </ListItem>
          ))}
        </Card>
      </div>
    </div>
  )
}
