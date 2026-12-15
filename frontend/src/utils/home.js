export function homePath(user) {
  if (user?.level === 'super') return '/super'
  return user?.role === 'admin' ? '/admin' : '/'
}
