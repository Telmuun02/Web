import { useState } from 'react'
import PageHeader from '../../components/UI/PageHeader'
import Card from '../../components/UI/Card'
import Table from '../../components/UI/Table'
import Badge from '../../components/UI/Badge'
import Segmented from '../../components/UI/Segmented'
import useApi from '../../hooks/useApi'
import { dateTime } from '../../utils/format'
import { t, ts } from '../../i18n'
import './styles/Super.css'

const types = {
  payment: { label: t('Төлбөр'), tone: 'green' },
  announcement: { label: t('Зарлал'), tone: 'navy' },
  poll: { label: t('Санал хураалт'), tone: 'orange' },
}

const columns = [
  { label: t('Цаг'), width: 120 },
  { label: t('Ажилтан'), width: 180 },
  { label: t('Үйлдэл') },
  { label: t('Төрөл'), width: 140 },
]

export default function SuperAudit() {
  const [admin, setAdmin] = useState('all')
  const { data: admins } = useApi('/super/admins', null, { fallback: [] })
  const { data: rows, loading, error } = useApi('/super/audit', admin === 'all' ? null : { admin }, { fallback: [] })

  const options = [{ value: 'all', label: t('Бүгд') }, ...admins.map((a) => ({ value: String(a.id), label: a.name }))]

  return (
    <div className="super">
      <PageHeader sub={t('Ажилтан бүрийн бүртгэсэн төлбөр, зарлал, санал хураалт')} title={t('Үйлдлийн бүртгэл')} />
      {error && <p role="alert">{error}</p>}

      <Segmented label={t('Ажилтан')} variant="pills" options={options} value={admin} onChange={setAdmin} />

      <Card title={loading ? t('Бүртгэл') : t('{0} бүртгэл', rows.length)}>
        {loading && <p className="super-empty" role="status">{t('Уншиж байна…')}</p>}
        {!loading && rows.length === 0 && <p className="super-empty">{t('Бүртгэл байхгүй.')}</p>}
        {rows.length > 0 && (
          <Table columns={columns}>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="dim">{dateTime(r.at)}</td>
                <td className="bold">{r.who}</td>
                <td>{ts(r.what)}</td>
                <td><Badge tone={types[r.type].tone} small>{types[r.type].label}</Badge></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  )
}
