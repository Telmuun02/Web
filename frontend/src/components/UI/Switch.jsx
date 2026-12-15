/**
 * Асаах, унтраах товч.
 * Ашигладаг газрууд:
 * pages/admin/Announcements
 * pages/admin/Reports
 * pages/resident/Requests
 */

import ListItem from './ListItem'
import './Switch.css'

export default function Switch({ label, hint, checked, disabled, onChange }) {
  return (
    <ListItem title={label} hint={hint}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        className={checked ? 'ui-switch on' : 'ui-switch'}
        onClick={() => onChange(!checked)}
      >
        <span className="ui-switch-knob" />
      </button>
    </ListItem>
  )
}
