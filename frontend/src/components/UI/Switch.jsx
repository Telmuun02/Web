/**
 * Асаах/унтраах мөр — ListItem-ийн баруун талд товч нэмсэн.
 * role="switch" + aria-checked — дэлгэц уншигч асаалттай эсэхийг хэлнэ. disabled — харагдана, дарж болохгүй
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
