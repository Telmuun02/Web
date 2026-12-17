/**
 * / — нэвтрээгүй бол /login, ажилтан бол /admin, оршин суугч бол /home
 */
import { Redirect } from 'expo-router'
import { useAuth } from '../lib/auth'

export default function Index() {
  const { user } = useAuth()
  if (user === undefined) return null
  return <Redirect href={!user ? '/login' : user.role === 'admin' ? '/admin' : '/home'} />
}
