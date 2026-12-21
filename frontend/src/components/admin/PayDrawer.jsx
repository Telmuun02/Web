/**
 * Төлбөр бүртгэх цонх.
 * Ашигладаг газрууд:
 * pages/admin/Invoices
 */

import CloseOutlined from '@mui/icons-material/CloseOutlined'
import Button from '../UI/Button'
import Field from '../UI/Field'
import { money } from '../../utils/format'
import { t } from '../../i18n'
import './PayDrawer.css'

export default function PayDrawer({ invoice, onClose, onSave }) {
  const left = invoice.total - invoice.paid

  function save(e) {
    e.preventDefault()
    const data = new FormData(e.target)
    onSave({
      amount: Number(data.get('amount')),
      method: data.get('method'),
      note: data.get('note'),
    })
  }

  return (
    <div className="pay-overlay" onClick={onClose}>
      <form
        className="pay-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={save}
      >
        <div className="pay-head">
          <div>
            <h2 id="pay-title">{t('Төлбөр бүртгэх')}</h2>
            <span className="pay-muted">{t('{0} тоот · {1} · {2}', invoice.unit, invoice.name, invoice.period)}</span>
          </div>
          <button type="button" className="pay-close" onClick={onClose} aria-label={t('Хаах')}>
            <CloseOutlined sx={{ fontSize: 20 }} />
          </button>
        </div>

        <div className="pay-left">
          <span className="pay-muted">{t('Үлдэгдэл')}</span>
          <span className="pay-left-value">{money(left)}</span>
        </div>

        <Field label={t('Төлсөн дүн (₮)')}>
          <input name="amount" type="number" min="1" max={left} step="1" defaultValue={left} required />
        </Field>

        <Field label={t('Төлбөрийн хэлбэр')}>
          <select name="method" defaultValue="cash">
            <option value="cash">{t('Бэлэн мөнгө')}</option>
            <option value="bank">{t('Дансаар шилжүүлсэн')}</option>
          </select>
        </Field>

        <Field label={t('Тэмдэглэл')}>
          <textarea name="note" rows="3" placeholder={t('Жишээ: жижүүрийн өрөөнд хүлээж авсан')} />
        </Field>

        <span className="pay-hint">
          {t('Бүртгэсэн төлбөрийг устгах боломжгүй; алдаатай бол буцаалт бичлэг нэмнэ.')}
        </span>

        <div className="pay-actions">
          <Button type="button" onClick={onClose}>{t('Цуцлах')}</Button>
          <Button type="submit" variant="dark">{t('Бүртгэх')}</Button>
        </div>
      </form>
    </div>
  )
}
