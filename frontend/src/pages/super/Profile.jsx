import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import api from '../../api/client'
import PageHeader from '../../components/UI/PageHeader'
import Card from '../../components/UI/Card'
import Field from '../../components/UI/Field'
import Button from '../../components/UI/Button'
import Toast from '../../components/UI/Toast'
import { t } from '../../i18n'
import '../admin/styles/Profile.css'
import './styles/Super.css'

export default function SuperProfile() {
  const { user, onLogout, onUserChange } = useOutletContext()
  const [form, setForm] = useState({ name: user.name ?? '', phone: user.phone ?? '', email: user.email ?? '', password: '', newPassword: '' })
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const edit = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function save() {
    setError('')
    try {
      const updated = await api.put('/profile', form)
      onUserChange?.({ ...user, ...updated })
      setForm((f) => ({ ...f, password: '', newPassword: '' }))
      setToast(t('Хувийн мэдээлэл хадгалагдлаа'))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="super">
      <PageHeader sub={t('Супер админ')} title={user.name}>
        <Button onClick={onLogout}>{t('Системээс гарах')}</Button>
      </PageHeader>

      <Toast>{toast}</Toast>

      <Card title={t('Хувийн мэдээлэл')} action={<Button variant="dark" size="small" onClick={save}>{t('Хадгалах')}</Button>}>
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
          <Field label={t('Шинэ нууц үг')}>
            <input type="password" autoComplete="new-password" placeholder={t('Солихгүй бол хоосон')} value={form.newPassword} onChange={edit('newPassword')} />
          </Field>
          <Field label={t('Одоогийн нууц үг')}>
            <input type="password" autoComplete="current-password" placeholder={t('Өөрчлөлтөө баталгаажуулах')} value={form.password} onChange={edit('password')} />
          </Field>
        </div>
        {error && <p className="profile-error" role="alert">{error}</p>}
      </Card>
    </div>
  )
}
