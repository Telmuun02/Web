import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import api from '../../api/client'
import Button from '../../components/UI/Button'
import Card from '../../components/UI/Card'
import Field from '../../components/UI/Field'
import Toast from '../../components/UI/Toast'
import LiveBar from '../../components/admin/LiveBar'
import useApi from '../../hooks/useApi'
import { dateTime, positionNames } from '../../utils/format'
import { t, ts } from '../../i18n'
import './styles/Profile.css'

const statItems = [
  { key: 'payments', label: t('Энэ сард бүртгэсэн төлбөр') },
  { key: 'announcements', label: t('Энэ сард нийтэлсэн зарлал') },
  { key: 'polls', label: t('Энэ сард үүсгэсэн санал хураалт') },
]

export default function Profile() {
  const { user, onLogout, onUserChange } = useOutletContext()
  const { data: activity } = useApi('/admin/activity', null, { fallback: { counts: {}, recent: [] }, live: ['payments', 'announcements', 'polls'] })
  const [form, setForm] = useState({ name: user.name ?? '', phone: user.phone ?? '', email: user.email ?? '', password: '' })
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const roleLabel = positionNames[user.position] ?? t('Ажилтан')
  const edit = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function saveInfo() {
    setError('')
    try {
      const updated = await api.put('/profile', form)
      onUserChange?.({ ...user, ...updated })
      setForm((f) => ({ ...f, password: '' }))
      setToast(t('Хувийн мэдээлэл хадгалагдлаа'))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="profile">
      <LiveBar page="profile" />

      <section className="profile-hero" aria-label={t('Профайлын тойм')}>
        <span className="profile-avatar">{form.name[0]?.toUpperCase()}</span>

        <div className="profile-who">
          <h1>{form.name}</h1>
          <span className="profile-sub">{roleLabel}</span>
        </div>

        <div className="profile-stats">
          {statItems.map((s) => (
            <div key={s.key} className="profile-stat">
              <span className="profile-stat-value">{activity.counts[s.key] ?? '—'}</span>
              <span className="profile-stat-label">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <Toast>{toast}</Toast>

      <div className="profile-columns">
        <div className="profile-col wide">
          <Card
            title={t('Хувийн мэдээлэл')}
            action={<Button variant="dark" size="small" onClick={saveInfo}>{t('Хадгалах')}</Button>}
          >
            <div className="profile-form">
              <Field label={t('Нэр')}>
                <input value={form.name} onChange={edit('name')} />
              </Field>
              <Field label={t('Утас')}>
                <input inputMode="tel" value={form.phone} onChange={edit('phone')} />
              </Field>
              <Field label={t('Имэйл')}>
                <input type="email" value={form.email} onChange={edit('email')} />
              </Field>
              <Field label={t('Албан тушаал')}>
                <input value={roleLabel} readOnly />
              </Field>
              <Field label={t('Одоогийн нууц үг')}>
                <input
                  type="password"
                  autoComplete="current-password"
                  placeholder={t('Өөрчлөлтөө баталгаажуулах')}
                  value={form.password}
                  onChange={edit('password')}
                />
              </Field>
            </div>
            {error && <p className="profile-error" role="alert">{error}</p>}
            <span className="profile-muted">{t('Албан тушаал ба эрхийг зөвхөн СӨХ-ийн дарга өөрчилнө.')}</span>
          </Card>
        </div>

        <div className="profile-col">
          <Card title={t('Сүүлийн үйлдэл')} action={<Link to="/admin/reports" className="profile-link">{t('Тайлан →')}</Link>}>
            <div>
              {activity.recent.length === 0 && <span className="profile-muted small">{t('Бүртгэсэн үйлдэл алга')}</span>}
              {activity.recent.map((a) => (
                <div key={a.id} className="profile-activity">
                  <span className="profile-dot" aria-hidden="true" />
                  <span className="profile-activity-text">
                    <span>{ts(a.what)}</span>
                    <span className="profile-muted small">{dateTime(a.at)}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <button type="button" className="profile-logout" onClick={onLogout}>{t('Системээс гарах')}</button>
        </div>
      </div>
    </div>
  )
}
