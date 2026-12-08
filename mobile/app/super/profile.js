/**
 * Профайл — /super/profile (вэбийн super/Profile.jsx)
 * Нэр, утас, имэйл, шинэ нууц үг — одоогийн нууц үгээр баталгаажуулна; Гарах
 * PUT /api/profile { name, phone, email, password, newPassword? }
 *
 * save() - хадгалаад useAuth-ийн хэрэглэгчийг шинэчилнэ; logout() - token устгаад /login
 */
import { useState } from 'react'
import { router } from 'expo-router'
import { useAuth } from '../../lib/auth'
import api from '../../lib/api'
import { Button, Card, Notice, Screen, TextField } from '../../components/UI'

export default function SuperProfile() {
  const auth = useAuth()
  const [form, setForm] = useState({ name: auth.user.name ?? '', phone: auth.user.phone ?? '', email: auth.user.email ?? '', password: '', newPassword: '' })
  const [status, setStatus] = useState({ busy: false, error: '', ok: '' })
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))

  async function save() {
    setStatus({ busy: true, error: '', ok: '' })
    try {
      auth.setUser(await api.put('/profile', form))
      setForm((f) => ({ ...f, password: '', newPassword: '' }))
      setStatus({ busy: false, error: '', ok: 'Хадгаллаа' })
    } catch (err) {
      setStatus({ busy: false, error: err.message, ok: '' })
    }
  }

  async function logout() {
    await auth.logout()
    router.replace('/login')
  }

  return (
    <Screen>
      <Card>
        <TextField label="Нэр" value={form.name} onChangeText={set('name')} />
        <TextField label="Утас" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        <TextField label="Имэйл" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
        <TextField label="Шинэ нууц үг (солихгүй бол хоосон)" value={form.newPassword} onChangeText={set('newPassword')} secureTextEntry autoComplete="new-password" />
        <TextField label="Одоогийн нууц үг (баталгаажуулах)" value={form.password} onChangeText={set('password')} secureTextEntry autoComplete="current-password" />
        {status.error ? <Notice tone="red">{status.error}</Notice> : null}
        {status.ok ? <Notice tone="green" icon="check-circle">{status.ok}</Notice> : null}
        <Button title={status.busy ? 'Хадгалж байна…' : 'Хадгалах'} onPress={save} disabled={status.busy || !form.password} />
      </Card>
      <Button title="Гарах" variant="danger" icon="logout" onPress={logout} />
    </Screen>
  )
}
