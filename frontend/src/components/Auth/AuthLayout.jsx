/**
 * Нэвтрэх, нууц үг сэргээх хуудсуудын хүрээ.
 * Ашигладаг газрууд:
 * pages/ForgotPassword
 * pages/Login
 */

import BuildOutlined from '@mui/icons-material/BuildOutlined'
import HowToVoteOutlined from '@mui/icons-material/HowToVoteOutlined'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import Brand from '../App/Brand'
import LangToggle from '../App/LangToggle'
import { t } from '../../i18n'
import './AuthLayout.css'

const features = [
  { icon: ReceiptLongOutlined, text: t('Нэхэмжлэл, төлбөрөө шалгах') },
  { icon: BuildOutlined, text: t('Засварын хүсэлт илгээх') },
  { icon: HowToVoteOutlined, text: t('Санал хураалтад оролцох') },
]

export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <aside className="auth-hero">
        <Brand />
        <LangToggle className="auth-lang" />

        <div className="auth-hero-body">
          <h1>{t('Хотхоныхоо бүх зүйлийг нэг дороос')}</h1>
          <ul className="auth-features">
            {features.map((f) => (
              <li key={f.text}>
                <span className="auth-feature-icon"><f.icon sx={{ fontSize: 18 }} /></span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>

        <span className="auth-footnote">© 2026 SUKH Hub</span>
      </aside>

      <main className="auth-main">{children}</main>
    </div>
  )
}
