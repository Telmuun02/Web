/**
 * Дэлгэцийн голд гарах цонх.
 * Ашигладаг газрууд:
 * pages/admin/Announcements
 * pages/admin/Settings
 */

import { useEffect, useRef } from 'react'
import CloseOutlined from '@mui/icons-material/CloseOutlined'
import Card from './Card'
import { t } from '../../i18n'
import './Dialog.css'

export default function Dialog({ title, sub, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className="ui-dialog"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
    >
      <Card
        title={title}
        sub={sub}
        action={(
          <button type="button" className="ui-dialog-close" aria-label={t('Хаах')} onClick={() => ref.current.close()}>
            <CloseOutlined sx={{ fontSize: 20 }} />
          </button>
        )}
      >
        {children}
      </Card>
    </dialog>
  )
}
