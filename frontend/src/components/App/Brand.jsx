/**
 * Лого ба системийн нэр.
 * Ашигладаг газрууд:
 * components/Auth/AuthLayout
 * components/admin/Navbar
 * components/resident/ResidentHeader
 * pages/Landing
 */

import { Link } from 'react-router-dom'
import ApartmentOutlined from '@mui/icons-material/ApartmentOutlined'
import SantaHat from './SantaHat'
import { t } from '../../i18n'
import './Brand.css'

export default function Brand({ showSub = true, hat = false }) {
  return (
    <Link to="/" className="brand" aria-label={t('SUKH Hub — танилцуулга руу')}>
      <span className="brand-logo">
        <ApartmentOutlined sx={{ fontSize: 20 }} />
        {hat && <SantaHat />}
      </span>
      <span className="brand-text">
        <span className="brand-name">SUKH Hub</span>
        {showSub && <span className="brand-sub">{t('Нарны хотхон')}</span>}
      </span>
    </Link>
  )
}
