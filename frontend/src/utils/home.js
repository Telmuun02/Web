/**
 * Хэрэглэгч бүрийн "нүүр" хуудас — нэвтэрсний дараа, эсвэл өөр хэсэгт орох гэвэл энд буцаана.
 * Супер админ → /super, ажилтан → /admin, оршин суугч → /
 */

export function homePath(user) {
  if (user?.level === 'super') return '/super'
  return user?.role === 'admin' ? '/admin' : '/'
}
