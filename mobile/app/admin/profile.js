/**
 * Миний профайл — /admin/profile (вэбийн admin/Profile.jsx). Цэснээс орно.
 * Нэр, утас, имэйл солих — одоогийн нууц үгээр баталгаажуулна.
 * PUT /api/profile { name, phone, email, password } → шинэчлэгдсэн хэрэглэгч
 *
 * save() - хадгалаад useAuth-ийн хэрэглэгчийг шинэчилнэ
 */
import { useState } from 'react'
import { useAuth } from '../../lib/auth'
import api from '../../lib/api'
import { Button, Card, Notice, Screen, TextField } from '../../components/UI'

export default function AdminProfile() {
  const auth = useAuth()
  const [form, setForm] = useState({ name: auth.user.name ?? '', phone: auth.user.phone ?? '', email: auth.user.email ?? '', password: '' })
  const [status, setStatus] = useState({ busy: false, error: '', ok: '' })
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))

  async function save() {
    setStatus({ busy: true, error: '', ok: '' })
    try {
      auth.setUser(await api.put('/profile', form))
      setForm((f) => ({ ...f, password: '' }))
      setStatus({ busy: false, error: '', ok: 'Хадгаллаа' })
    } catch (err) {
      setStatus({ busy: false, error: err.message, ok: '' })
    }
  }

  return (
    <Screen>
      <Card>
        <TextField label="Нэр" value={form.name} onChangeText={set('name')} />
        <TextField label="Утас" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        <TextField label="Имэйл" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
        <TextField label="Одоогийн нууц үг (баталгаажуулах)" value={form.password} onChangeText={set('password')} secureTextEntry autoComplete="current-password" />
        {status.error ? <Notice tone="red">{status.error}</Notice> : null}
        {status.ok ? <Notice tone="green" icon="check-circle">{status.ok}</Notice> : null}
        <Button title={status.busy ? 'Хадгалж байна…' : 'Хадгалах'} onPress={save} disabled={status.busy || !form.password} />
      </Card>
    </Screen>
  )
}
