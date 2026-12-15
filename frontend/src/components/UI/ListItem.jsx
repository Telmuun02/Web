/**
 * Icon, гарчиг, тайлбартай мөр.
 * Ашигладаг газрууд:
 * components/UI/Switch
 * pages/admin/Settings
 * pages/admin/Units
 * pages/super/Dashboard
 */

import './ListItem.css'

export default function ListItem({ icon, title, hint, children }) {
  return (
    <div className="ui-item">
      {icon}
      <span className="ui-item-text">
        <span className="ui-item-title">{title}</span>
        {hint && <span className="ui-item-hint">{hint}</span>}
      </span>
      {children}
    </div>
  )
}
