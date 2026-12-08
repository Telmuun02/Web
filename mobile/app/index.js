/**
 * / — нэвтрээгүй бол /login, супер админ бол /super, ажилтан бол /admin, оршин суугч бол /home
 */
import { Redirect } from 'expo-router'
import { useAuth } from '../lib/auth'

export default function Index() {
  const { user } = useAuth()
  if (user === undefined) return null
  const home = !user ? '/login' : user.level === 'super' ? '/super' : user.role === 'admin' ? '/admin' : '/home'
  return <Redirect href={home} />
}
