/**
 * VerifyFlow({ mode }) — утсаар бүртгүүлэх / нууц үг сэргээх (вэбийн ForgotPassword.jsx-тэй ижил, verify.mn reverse SMS):
 *   phone    — утас → POST /api/auth/verify → { id, shortcode, code, smsUri, expiresAt }
 *   sms      — хэрэглэгч кодоо shortcode руу SMS-ээр илгээнэ ("SMS илгээх" — мессеж бэлэн бичигдсэн нээгдэнэ), 3 сек тутам GET /api/auth/verify/:id
 *   password — POST /api/auth/verify/:id/complete { password } → { token } (шууд нэвтэрнэ) эсвэл { pending: true }
 *   pending  — тоотод холбогдоогүй: СӨХ холбох хүртэл хүлээнэ
 * mode: 'register' (/register) | 'reset' (/forgot-password) — урсгал адилхан, бичиг нь өөр
 *
 * start() - код авна; complete() - нууц үг хадгална
 */
import { useEffect, useState } from 'react'
import { Linking, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import api from '../lib/api'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'
import AuthLayout from './AuthLayout'
import AuthHead from './AuthHead'
import LinkText from './LinkText'
import { Button, Notice, Text, TextField } from './UI'

const MIN_PASSWORD = 8
const POLL_MS = 3000

const texts = {
  register: { title: 'Бүртгүүлэх', lead: 'Утасны дугаараа оруулна уу. Утсаа SMS-ээр баталгаажуулаад нууц үгээ тохируулна.' },
  reset: { title: 'Нууц үг сэргээх', lead: 'Бүртгэлтэй утасны дугаараа оруулна уу. Утсаа баталгаажуулаад шинэ нууц үг тохируулна.' },
}

export default function VerifyFlow({ mode }) {
  const c = useTheme()
  const auth = useAuth()
  const params = useLocalSearchParams()
  const t = texts[mode]
  const [step, setStep] = useState('phone')
  const [phone, setPhone] = useState(params.login ?? '')
  const [session, setSession] = useState(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (step !== 'sms' || !session) return
    const tick = setInterval(() => setNow(Date.now()), 1000)
    const poll = setInterval(async () => {
      try {
        const { status, activated } = await api.get(`/auth/verify/${session.id}`)
        if (status === 'verified') {
          setSession((s) => ({ ...s, activated }))
          setStep('password')
          setError('')
        } else if (status === 'expired') {
          setStep('phone')
          setError('Хугацаа дууссан. Дахин код авна уу.')
        }
      } catch {}
    }, POLL_MS)
    return () => {
      clearInterval(tick)
      clearInterval(poll)
    }
  }, [step, session])

  async function start() {
    setError('')
    setBusy(true)
    try {
      setSession(await api.post('/auth/verify', { phone: phone.trim() }))
      setNow(Date.now())
      setStep('sms')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function complete() {
    setError('')
    if (password.length < MIN_PASSWORD) return setError(`Нууц үг дор хаяж ${MIN_PASSWORD} тэмдэгт байх ёстой`)
    if (password !== confirm) return setError('Нууц үг таарахгүй байна')
    setBusy(true)
    try {
      const result = await api.post(`/auth/verify/${session.id}/complete`, { password })
      if (result.pending) {
        setStep('pending')
        setBusy(false)
        return
      }
      await auth.login(result.token)
      router.replace('/')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const left = session ? Math.max(0, Math.floor((new Date(session.expiresAt) - now) / 1000)) : 0
  const countdown = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  const errorBox = error ? <Notice tone="red" icon="error-outline">{error}</Notice> : null

  if (step === 'sms') {
    return (
      <AuthLayout>
        <LinkText icon="arrow-back" onPress={() => setStep('phone')}>Өөр дугаар оруулах</LinkText>
        <AuthHead title="Утсаа баталгаажуулна уу" lead={`${phone.trim()} дугаараасаа ${session.shortcode} руу доорх кодыг SMS-ээр илгээнэ үү.`} />
        <View style={{ padding: 16, borderRadius: 16, backgroundColor: c.tintNavy, alignItems: 'center' }} accessibilityLabel={`Илгээх код ${session.code}`}>
          <Text size={32} display style={{ letterSpacing: 4 }}>{session.code}</Text>
        </View>
        <Button title="SMS илгээх" icon="sms" onPress={() => Linking.openURL(session.smsUri)} />
        <Text size={14} color={c.mutedText} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>Таны SMS-ийг хүлээж байна · {countdown}</Text>
        <Text size={13} color={c.mutedText}>Оператор 150₮ авна. 2 SIM-тэй бол бүртгэлтэй дугаарын SIM-ээ сонгоно уу.</Text>
      </AuthLayout>
    )
  }

  if (step === 'password') {
    return (
      <AuthLayout>
        <AuthHead title={session?.activated ? 'Шинэ нууц үг' : 'Нууц үг тохируулах'} lead="Утас баталгаажлаа ✓ Одоо нэвтрэх нууц үгээ оруулна уу." />
        {errorBox}
        <TextField label={`Нууц үг (дор хаяж ${MIN_PASSWORD} тэмдэгт)`} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
        <TextField label="Нууц үг давтах" value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" textContentType="newPassword" onSubmitEditing={complete} />
        <Button title={busy ? 'Хадгалж байна…' : 'Хадгалаад нэвтрэх'} onPress={complete} disabled={busy || !password || !confirm} />
      </AuthLayout>
    )
  }

  if (step === 'pending') {
    return (
      <AuthLayout>
        <AuthHead
          title="Бүртгэл үүслээ ✓"
          lead={`${phone.trim()} дугаар баталгаажлаа. СӨХ-ийн ажилтан таныг тоотод тань холбосны дараа энэ утас, нууц үгээрээ нэвтэрнэ. Хурдан холбуулахыг хүсвэл СӨХ-д тоотоо хэлээрэй.`}
        />
        <Button title="Нэвтрэх хуудас руу" onPress={() => router.replace({ pathname: '/login', params: { login: phone.trim() } })} />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <LinkText icon="arrow-back" onPress={() => router.back()}>Нэвтрэх рүү буцах</LinkText>
      <AuthHead title={t.title} lead={t.lead} />
      {errorBox}
      <TextField label="Утасны дугаар" value={phone} onChangeText={setPhone} placeholder="99112233" keyboardType="phone-pad" autoComplete="tel" onSubmitEditing={start} />
      <Text size={13} color={c.mutedText}>Бүртгүүлсний дараа СӨХ таныг тоотод тань холбоно</Text>
      <Button title={busy ? 'Түр хүлээнэ үү…' : 'Код авах'} onPress={start} disabled={busy || !phone.trim()} />
    </AuthLayout>
  )
}
