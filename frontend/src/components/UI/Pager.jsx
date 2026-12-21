/**
 * Нэг хуудсанд харуулах мөрийн тоо, өмнөх, дараагийн хуудас руу шилжих товчнууд.
 * Ашигладаг газрууд:
 * pages/admin/Invoices
 * pages/admin/Requests
 * pages/admin/Units
 */

import Button from './Button'
import { t } from '../../i18n'
import './Pager.css'

const sizes = [10, 30, 50, 100]

export default function Pager({ page, size, total = 0, onPage, onSize }) {
  const pages = Math.max(1, Math.ceil(total / size))

  function go(e) {
    const n = Math.min(Math.max(Number(e.target.value) || 1, 1), pages)
    e.target.value = n
    onPage(n - 1)
  }

  return (
    <div className="ui-pager">
      <label>
        {t('Нэг хуудсанд')}
        <select value={size} onChange={(e) => { onSize(Number(e.target.value)); onPage(0) }}>
          {sizes.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <Button size="small" disabled={page === 0} onClick={() => onPage(page - 1)}>{t('← Өмнөх')}</Button>
      <label>
        <input
          key={page}
          type="number"
          min="1"
          max={pages}
          defaultValue={page + 1}
          aria-label={t('Хуудасны дугаар')}
          onBlur={go}
          onKeyDown={(e) => e.key === 'Enter' && go(e)}
        />
        {t('/ {0} хуудас', pages)}
      </label>
      <Button size="small" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>{t('Дараах →')}</Button>
    </div>
  )
}
