import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import { useTheme } from './useTheme'
import { t } from '../i18n'

export default function ThemeToggle({ className, labelClassName }) {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  const label = dark ? t('Цайвар горим') : t('Бараан горим')
  const Icon = dark ? LightModeOutlined : DarkModeOutlined

  return (
    <button type="button" className={className} onClick={toggle} aria-label={label} title={label}>
      <Icon sx={{ fontSize: labelClassName ? 18 : 22 }} />
      {labelClassName && <span className={labelClassName}>{label}</span>}
    </button>
  )
}
