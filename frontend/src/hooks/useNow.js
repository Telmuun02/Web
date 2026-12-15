/**
 * Секунд тутам шинэчлэгдэх одоогийн цаг.
 * Ашигладаг газрууд:
 * components/admin/LiveBar
 * pages/ForgotPassword
 * pages/admin/Dashboard
 * pages/resident/Cameras
 */

import { useEffect, useState } from 'react'

export default function useNow() {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  return now
}
