/**
 * Нэвтрэх хуудас — /login (вэбийн pages/Login.jsx-тэй ижил)
 * Утас (оршин суугч) эсвэл и-мэйл (ажилтан) + нууц үг, аль эрхээр нэвтрэхийг сонгоно. Сүүлд сонгосныг SecureStore-д санана.
 * POST /api/auth/login { login, password, as } → { token } → useAuth().login(token) (GET /api/auth/me) → / (role-оор нь нүүр рүү)
 * params.login — бүртгүүлэх, нууц үг сэргээхээс буцахад утсыг нь бөглөнө
 *
 * submit() - нэвтэрнэ, алдаа гарвал улаан Notice-д харуулна
 */
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import api from '../lib/api'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'
import AuthLayout from '../components/AuthLayout'
import AuthHead from '../components/AuthHead'
import LinkText from '../components/LinkText'
import { Button, Notice, Segmented, Text, TextField } from '../components/UI'

const roles = [
  { value: 'user', label: 'Оршин суугч' },
  { value: 'admin', label: 'Ажилтан' },
]

export default function Login() {
  const c = useTheme()
  const auth = useAuth()
  const params = useLocalSearchParams()
  const [login, setLogin] = useState(params.login ?? '')
  const [password, setPassword] = useState('')
  const [as, setAs] = useState('user')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const resident = as === 'user'

  useEffect(() => {
    SecureStore.getItemAsync('login-as').then((v) => v === 'admin' && setAs('admin'))
  }, [])

  async function submit() {
    setError('')
    setBusy(true)
    try {
      const { token } = await api.post('/auth/login', { login: login.trim(), password, as })
      await SecureStore.setItemAsync('login-as', as)
      await auth.login(token)
      router.replace('/')
    } catch (err) {
      setError(err.message || 'Нэвтрэх нэр эсвэл нууц үг буруу байна')
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <AuthHead title="Нэвтрэх" lead={resident ? 'Утасны дугаар, нууц үгээрээ нэвтэрнэ үү' : 'Ажилтны имэйл хаяг, нууц үгээрээ нэвтэрнэ үү'} />
      <Segmented label="Аль эрхээр нэвтрэх" options={roles} value={as} onChange={setAs} />
      {error ? <Notice tone="red" icon="error-outline">{error}</Notice> : null}

      <TextField
        label={resident ? 'Утасны дугаар' : 'Имэйл'}
        value={login}
        onChangeText={setLogin}
        placeholder={resident ? '99112233' : 'name@gmail.com'}
        keyboardType={resident ? 'phone-pad' : 'email-address'}
        autoCapitalize="none"
        autoComplete={resident ? 'tel' : 'email'}
        textContentType="username"
      />
      <TextField label="Нууц үг" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={submit} />

      {resident ? (
        <LinkText onPress={() => router.push({ pathname: '/forgot-password', params: { login: login.trim() } })}>Нууц үгээ мартсан?</LinkText>
      ) : (
        <Text size={14} color={c.mutedText}>Нууц үгээ мартсан бол СӨХ-ийн даргад хандана уу</Text>
      )}

      <Button title={busy ? 'Нэвтэрч байна…' : 'Нэвтрэх'} onPress={submit} disabled={busy || !login.trim() || !password} />

      {resident && (
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
          <Text size={14} color={c.mutedText}>Анх удаа юу?</Text>
          <LinkText onPress={() => router.push({ pathname: '/register', params: { login: login.trim() } })}>Утсаараа бүртгүүлэх</LinkText>
        </View>
      )}
    </AuthLayout>
  )
}
