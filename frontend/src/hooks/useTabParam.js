/**
 * Идэвхтэй tab-ыг URL-ийн ?tab=-д хадгална.
 * Ашигладаг газрууд:
 * pages/admin/Invoices
 * pages/admin/Requests
 * pages/admin/Units
 * pages/resident/Chat
 */

import { useSearchParams } from 'react-router-dom'

export default function useTabParam(defaultKey) {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') ?? defaultKey

  function setTab(key) {
    setSearchParams(key === defaultKey ? {} : { tab: key }, { replace: true })
  }

  return [tab, setTab]
}
