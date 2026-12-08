/**
 * Route-ийн хамгаалалт — зөвхөн тухайн role-той хэрэглэгчийг оруулна.
 * level өгвөл түвшинг нь ч шалгана: level="super" — зөвхөн супер админ, level="admin" — зөвхөн энгийн ажилтан
 * Өөр role-той бол өөрийнх нь нүүр рүү буцаана (оршин суугч /admin руу орох гэвэл → /)
 * Санамж: энэ нь зөвхөн хуудсыг нуудаг. API-г хамгаалах шалгалт backend дээр байх ёстой
 */

import { Navigate, Outlet } from 'react-router-dom'
import { homePath } from '../utils/home'

export default function RequireRole({ user, role, level }) {
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role || (level && (user.level || 'admin') !== level)) return <Navigate to={homePath(user)} replace />
  return <Outlet />
}
