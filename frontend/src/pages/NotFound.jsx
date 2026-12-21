import { Link } from 'react-router-dom'
import { t } from '../i18n'
import './styles/NotFound.css'

export default function NotFound() {
  return (
    <main className="notfound">
      <span className="notfound-code" aria-hidden="true">404</span>
      <h1>{t('Хуудас олдсонгүй')}</h1>
      <p>{t('Таны хайсан хуудас устсан, нэр нь өөрчлөгдсөн эсвэл хаяг буруу бичигдсэн байж магадгүй.')}</p>
      <Link to="/" className="notfound-link">{t('Нүүр хуудас руу буцах')}</Link>
    </main>
  )
}
