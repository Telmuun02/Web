import TranslateOutlined from '@mui/icons-material/TranslateOutlined'
import { lang, switchLang } from '../../i18n'
import './LangToggle.css'

export default function LangToggle({ className, labelClassName }) {
  const label = lang === 'en' ? 'Монгол' : 'English'

  if (labelClassName) {
    return (
      <button type="button" className={className} onClick={switchLang} title={label}>
        <TranslateOutlined sx={{ fontSize: 18 }} />
        <span className={labelClassName}>{label}</span>
      </button>
    )
  }

  return (
    <button type="button" className={`${className} lang-toggle`} onClick={switchLang} aria-label={label} title={label}>
      <span className={lang === 'mn' ? 'active' : ''}>МН</span>/<span className={lang === 'en' ? 'active' : ''}>EN</span>
    </button>
  )
}
