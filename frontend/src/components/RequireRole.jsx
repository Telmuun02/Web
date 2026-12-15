/**
 * Эрх шалгах хамгаалалт.
 * Ашигладаг газрууд:
 * App
 */

import { Navigate, Outlet } from 'react-router-dom'
import { homePath } from '../utils/home'

export default function RequireRole({ user, role, level }) {
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role || (level && (user.level || 'admin') !== level)) return <Navigate to={homePath(user)} replace />
  return <Outlet />
}
