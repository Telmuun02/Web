/**
 * Хайлтын талбар.
 * Ашигладаг газрууд:
 * pages/admin/Chat
 * pages/admin/Invoices
 * pages/admin/Units
 * pages/super/Logs
 */

import SearchOutlined from '@mui/icons-material/SearchOutlined'
import './SearchInput.css'

export default function SearchInput({ value, onChange, placeholder }) {
  return (
    <label className="ui-search">
      <SearchOutlined sx={{ fontSize: 18 }} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </label>
  )
}
