import { Link } from 'react-router-dom'
import PageHeader from '../../components/UI/PageHeader'
import Card from '../../components/UI/Card'
import StatCard from '../../components/UI/StatCard'
import ListItem from '../../components/UI/ListItem'
import Button from '../../components/UI/Button'
import useApi from '../../hooks/useApi'
import { positionNames, dateTime } from '../../utils/format'
import { t, ts } from '../../i18n'
import './styles/Super.css'

export default function SuperDashboard() {
  const { data, error } = useApi('/super/dashboard', null, { fallback: null })

  if (error) return <p role="alert">{error}</p>
  if (!data) return null

  const { counts, team, recent } = data

  return (
    <div className="super">
      <PageHeader sub={t('Өөрийн ажилтнуудын үйлдлийг хянана')} title={t('Хяналтын самбар')}>
        <Button as={Link} to="/super/audit">{t('Бүх бүртгэл')}</Button>
        <Button as={Link} to="/super/staff" variant="primary">{t('Админууд')}</Button>
      </PageHeader>

      <div className="super-stats">
        <StatCard label={t('Нийт ажилтан')} value={counts.total} tone="dark" />
        <StatCard label={t('Идэвхтэй')} value={counts.active} />
        <StatCard label={t('Хаасан')} value={counts.blocked} tone={counts.blocked ? 'bad' : undefined} />
      </div>

      <div className="super-columns">
        <Card title={t('Сүүлийн үйлдэл')} action={<Link to="/super/audit">{t('Бүгдийг харах ›')}</Link>}>
          {recent.length === 0 && <p>{t('Үйлдэл алга.')}</p>}
          {recent.map((r) => (
            <ListItem key={r.id} title={r.who} hint={ts(r.what)}>
              <span className="super-time">{dateTime(r.at)}</span>
            </ListItem>
          ))}
        </Card>

        <Card title={t('Энэ сарын үйлдэл')} sub={t('Идэвхтэй ажилтан бүрээр')}>
          {team.map((a) => (
            <ListItem key={a.id} title={a.name} hint={positionNames[a.position] || a.position}>
              <span className="super-time">{t('{0} үйлдэл', a.month)}</span>
            </ListItem>
          ))}
        </Card>
      </div>
    </div>
  )
}
