/**
 * Нэрийн эхний үсэгтэй дугуй зураг.
 * Ашигладаг газрууд:
 * pages/admin/Settings
 */

import './Avatar.css'

export default function Avatar({ name, dark = false }) {
  return (
    <span className={dark ? 'ui-avatar dark' : 'ui-avatar'} aria-hidden="true">
      {name?.[0]?.toUpperCase()}
    </span>
  )
}
