import { Link } from 'react-router-dom'
import AndroidOutlined from '@mui/icons-material/AndroidOutlined'
import BuildOutlined from '@mui/icons-material/BuildOutlined'
import CampaignOutlined from '@mui/icons-material/CampaignOutlined'
import HowToVoteOutlined from '@mui/icons-material/HowToVoteOutlined'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import Brand from '../components/App/Brand'
import LangToggle from '../components/App/LangToggle'
import Button from '../components/UI/Button'
import { t } from '../i18n'
import './styles/Landing.css'

const features = [
  { icon: ReceiptLongOutlined, title: t('Нэхэмжлэл ба төлбөр'), text: t('Сар бүрийн нэхэмжлэл, төлбөрийн түүхээ харж, дансаар төлнө.') },
  { icon: BuildOutlined, title: t('Засварын хүсэлт'), text: t('Эвдрэлээ илгээж, засвар хэр явж байгааг хянана.') },
  { icon: CampaignOutlined, title: t('Зарлал'), text: t('Ус, дулаан хаагдах, хурал зэрэг мэдээг апп болон SMS-ээр авна.') },
  { icon: HowToVoteOutlined, title: t('Санал хураалт'), text: t('Хотхоны шийдвэрт гэрээсээ санал өгч, дүнг шууд харна.') },
]

const steps = [
  t('Утсаараа бүртгүүлнэ — СӨХ таныг тоотод тань холбоно'),
  t('Нууц үгээрээ нэвтэрнэ'),
  t('Нэхэмжлэл, хүсэлт, зарлалаа нэг дороос харна'),
]

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing-hero">
        <nav className="landing-bar" aria-label={t('Танилцуулгын цэс')}>
          <Brand showSub={false} />
          <LangToggle className="landing-lang" />
          <Button as={Link} to="/login">{t('Нэвтрэх')}</Button>
        </nav>

        <div className="landing-intro">
          <h1>{t('Хотхоныхоо бүх зүйлийг нэг дороос')}</h1>
          <p>
            {t('SUKH Hub — сууц өмчлөгчдийн холбооны нэхэмжлэл, төлбөр, засвар, зарлал, санал хураалтыг оршин суугч болон ажилтан нэг системээр удирдана.')}
          </p>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-features" aria-label={t('Боломжууд')}>
          {features.map((f) => (
            <div key={f.title} className="landing-feature">
              <span className="landing-feature-icon"><f.icon sx={{ fontSize: 22 }} /></span>
              <h2>{f.title}</h2>
              <p>{f.text}</p>
            </div>
          ))}
        </section>

        <section className="landing-start" aria-labelledby="start-title">
          <div className="landing-start-text">
            <h2 id="start-title">{t('Эхлэхэд бэлэн үү?')}</h2>
            <ol className="landing-steps">
              {steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <Button as={Link} to="/login" variant="primary" className="landing-cta">
            {t('Эхлэх')}
          </Button>
        </section>

        <section className="landing-start" aria-labelledby="app-title">
          <div className="landing-start-text">
            <h2 id="app-title">{t('Гар утасны апп')}</h2>
            <p>{t('Android утсандаа татаж суулгаад ашиглана')}</p>
          </div>
          <Button as="a" href="/api/app.apk" download variant="dark" className="landing-cta">
            <AndroidOutlined sx={{ fontSize: 20 }} />{' '}{t('Android апп татах')}
          </Button>
        </section>
      </main>

      <footer className="landing-footer">© 2026 SUKH Hub</footer>
    </div>
  )
}
