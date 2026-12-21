import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ArrowBackOutlined from '@mui/icons-material/ArrowBackOutlined'
import SmsOutlined from '@mui/icons-material/SmsOutlined'
import AuthLayout from '../components/Auth/AuthLayout'
import PasswordInput from '../components/Auth/PasswordInput'
import api from '../api/client'
import useNow from '../hooks/useNow'
import { homePath } from '../utils/home'
import { t } from '../i18n'
import './styles/Auth.css'

const MIN_PASSWORD = 8
const POLL_MS = 3000

const texts = {
  register: { title: t('Бүртгүүлэх'), lead: t('Утасны дугаараа оруулна уу. Утсаа SMS-ээр баталгаажуулаад нууц үгээ тохируулна.') },
  reset: { title: t('Нууц үг сэргээх'), lead: t('Бүртгэлтэй утасны дугаараа оруулна уу. Утсаа баталгаажуулаад шинэ нууц үг тохируулна.') },
}

export default function ForgotPassword({ mode = 'reset', onLogin }) {
  const navigate = useNavigate()
  const location = useLocation()
  const text = texts[mode]
  const [step, setStep] = useState('phone')
  const [phone, setPhone] = useState(location.state?.login ?? '')
  const [session, setSession] = useState(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const now = useNow()

  useEffect(() => {
    if (step !== 'sms' || !session) return
    const poll = setInterval(async () => {
      try {
        const { status, activated } = await api.get(`/auth/verify/${session.id}`)
        if (status === 'verified') {
          setSession((s) => ({ ...s, activated }))
          setStep('password')
          setError('')
        } else if (status === 'expired') {
          setStep('phone')
          setError(t('Хугацаа дууссан. Дахин код авна уу.'))
        }
      } catch {
      }
    }, POLL_MS)
    return () => clearInterval(poll)
  }, [step, session])

  async function start(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const created = await api.post('/auth/verify', { phone: phone.trim() })
      setSession(created)
      setStep('sms')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function complete(e) {
    e.preventDefault()
    setError('')
    if (password.length < MIN_PASSWORD) return setError(t('Нууц үг дор хаяж {0} тэмдэгт байх ёстой', MIN_PASSWORD))
    if (password !== confirm) return setError(t('Нууц үг таарахгүй байна'))

    setSubmitting(true)
    try {
      const result = await api.post(`/auth/verify/${session.id}/complete`, { password })
      if (result.pending) {
        setStep('pending')
        setSubmitting(false)
        return
      }
      const me = await api.get('/auth/me')
      onLogin?.(me)
      navigate(homePath(me), { replace: true })
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  const secondsLeft = session ? Math.max(0, Math.floor((new Date(session.expiresAt) - now) / 1000)) : 0
  const countdown = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`

  return (
    <AuthLayout>
      {step === 'phone' && (
        <form className="auth-card" onSubmit={start} noValidate>
          <Link to="/login" className="auth-back">
            <ArrowBackOutlined sx={{ fontSize: 16 }} />{' '}{t('Нэвтрэх рүү буцах')}
          </Link>
          <div className="auth-head">
            <h2>{text.title}</h2>
            <span className="auth-muted">{text.lead}</span>
          </div>

          {error && <div className="auth-error" role="alert">{error}</div>}

          <label className="auth-field">
            <span>{t('Утасны дугаар')}</span>
            <input
              type="tel"
              name="phone"
              inputMode="tel"
              autoComplete="tel"
              placeholder="99112233"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              autoFocus
            />
            <span className="auth-hint">{t('Бүртгүүлсний дараа СӨХ таныг тоотод тань холбоно')}</span>
          </label>

          <button type="submit" className="auth-submit" disabled={submitting || !phone.trim()}>
            {submitting ? t('Түр хүлээнэ үү…') : t('Код авах')}
          </button>
        </form>
      )}

      {step === 'sms' && session && (
        <div className="auth-card">
          <button type="button" className="auth-back" onClick={() => setStep('phone')}>
            <ArrowBackOutlined sx={{ fontSize: 16 }} />{' '}{t('Өөр дугаар оруулах')}
          </button>
          <div className="auth-head">
            <h2>{t('Утсаа баталгаажуулна уу')}</h2>
            <span className="auth-muted">
              <strong>{phone.trim()}</strong>{' '}{t('дугаараасаа')}{' '}<strong>{session.shortcode}</strong>{' '}{t('руу доорх кодыг SMS-ээр илгээнэ үү.')}
            </span>
          </div>

          <div className="auth-sms-code" aria-label={t('Илгээх код {0}', session.code)}>{session.code}</div>

          <a className="auth-submit auth-sms-btn" href={session.smsUri}>
            <SmsOutlined sx={{ fontSize: 20 }} />{' '}{t('SMS илгээх')}
          </a>

          <span className="auth-muted auth-help" role="status" aria-live="polite">
            <span className="auth-waiting" aria-hidden="true" />{' '}{t('Таны SMS-ийг хүлээж байна · {0}', countdown)}
          </span>
          <span className="auth-hint">
            {t('Оператор 150₮ авна. 2 SIM-тэй бол бүртгэлтэй дугаарын SIM-ээ сонгоно уу. Утсан дээрээ "SMS илгээх" дарвал мессеж бэлэн бичигдсэн нээгдэнэ.')}
          </span>
        </div>
      )}

      {step === 'password' && (
        <form className="auth-card" onSubmit={complete} noValidate>
          <div className="auth-head">
            <h2>{session?.activated ? t('Шинэ нууц үг') : t('Нууц үг тохируулах')}</h2>
            <span className="auth-muted">{t('Утас баталгаажлаа ✓ Одоо нэвтрэх нууц үгээ оруулна уу.')}</span>
          </div>

          {error && <div className="auth-error" role="alert">{error}</div>}

          <label className="auth-field">
            <span>{t('Нууц үг')}</span>
            <PasswordInput name="new-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
            <span className="auth-hint">{t('Дор хаяж {0} тэмдэгт', MIN_PASSWORD)}</span>
          </label>

          <label className="auth-field">
            <span>{t('Нууц үг давтах')}</span>
            <PasswordInput name="confirm-password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          </label>

          <button type="submit" className="auth-submit" disabled={submitting || !password || !confirm}>
            {submitting ? t('Хадгалж байна…') : t('Хадгалаад нэвтрэх')}
          </button>
        </form>
      )}

      {step === 'pending' && (
        <div className="auth-card">
          <div className="auth-head">
            <h2>{t('Бүртгэл үүслээ ✓')}</h2>
            <span className="auth-muted">
              <strong>{phone.trim()}</strong>{' '}{t('дугаар баталгаажлаа. СӨХ-ийн ажилтан таныг тоотод тань холбосны дараа энэ утас, нууц үгээрээ нэвтэрнэ. Хурдан холбуулахыг хүсвэл СӨХ-д тоотоо хэлээрэй.')}
            </span>
          </div>
          <Link to="/login" state={{ login: phone.trim() }} className="auth-submit auth-sms-btn">{t('Нэвтрэх хуудас руу')}</Link>
        </div>
      )}
    </AuthLayout>
  )
}
