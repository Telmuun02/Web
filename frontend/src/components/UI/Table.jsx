/**
 * Хүснэгт.
 * Ашигладаг газрууд:
 * pages/admin/Invoices
 * pages/admin/Polls
 * pages/admin/Reports
 * pages/admin/Units
 * pages/resident/Pay
 * pages/super/Admins
 * pages/super/Audit
 * pages/super/Logs
 */

import './Table.css'

export default function Table({ columns, minWidth = 640, children }) {
  return (
    <div className="ui-table-wrap">
      <table className="ui-table" style={{ minWidth }}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.label} className={c.align === 'right' ? 'num' : undefined} style={{ width: c.width }}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
