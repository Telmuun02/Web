import { Link, useOutletContext } from 'react-router-dom'
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LockResetOutlined from '@mui/icons-material/LockResetOutlined'
import PhoneIphoneOutlined from '@mui/icons-material/PhoneIphoneOutlined'
import Button from '../../components/UI/Button'
import useApi from '../../hooks/useApi'
import './styles/Profile.css'

export default function Profile() {
  const { user, onLogout } = useOutletContext()
  const { data, error } = useApi('/resident/profile', null, { fallback: null })

  const phones = data?.family ?? []
  const place = data?.unit ? `${data.unit.entrance}-р орц · ${data.unit.code} тоот` : 'Тоот бүртгэгдээгүй'

  return (
    <div className="res-profile-page">
      {error && <p role="alert">{error}</p>}

      <section className="pf-hero" aria-label="Профайлын тойм">
        <span className="pf-avatar" aria-hidden="true">
          <DarkModeOutlined sx={{ fontSize: 40 }} />
        </span>
        <div className="pf-who">
          <h1>{user.name}</h1>
          <span className="pf-muted">{data ? place : 'Ачааллаж байна…'}</span>
        </div>
        <div className="pf-tiles">
          <Link to="/pay" className="pf-tile">
            <span className="pf-muted small">Сүүлийн 12 сард</span>
            <span className="pf-tile-value">{data?.on_time_months ?? '—'} сар цагтаа</span>
          </Link>
          <div className="pf-tile">
            <span className="pf-muted small">Бүртгэлтэй утас</span>
            <span className="pf-tile-value">{data ? `${phones.length} утас` : '—'}</span>
          </div>
        </div>

        <Button as={Link} to="/forgot-password" state={{ login: user.phone ?? '' }}>
          <LockResetOutlined sx={{ fontSize: 18 }} /> Нууц үг солих
        </Button>
      </section>

      <div className="pf-columns">
        <section className="pf-card" aria-labelledby="fam-title">
          <div className="pf-card-head">
            <h2 id="fam-title">Бүртгэлтэй утас</h2>
          </div>
          {data && phones.length === 0 && <span className="pf-muted small">Бүртгэлтэй утас алга</span>}
          {phones.map((f) => (
            <div key={f.id} className="pf-member">
              <span className="pf-phone-icon" aria-hidden="true"><PhoneIphoneOutlined sx={{ fontSize: 20 }} /></span>
              <span className="pf-member-text">
                <span className="pf-member-name">{f.phone}</span>
                <span className="pf-muted small">{f.me ? 'Та энэ утсаар нэвтэрсэн' : 'Гэр бүлийн гишүүн'}</span>
              </span>
              <span className={f.app ? 'pf-app on' : 'pf-app'}>{f.app ? 'Идэвхжсэн' : 'Бүртгүүлээгүй'}</span>
            </div>
          ))}
          <span className="pf-muted small">Утас нэмэх, хасах бол СӨХ-д хандана уу.</span>
        </section>

        <button type="button" className="pf-logout" onClick={onLogout}>Гарах</button>
      </div>
    </div>
  )
}
