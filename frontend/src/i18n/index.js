export const lang = localStorage.getItem('lang') === 'en' ? 'en' : 'mn'

const { default: en, server } = lang === 'en' ? await import('./en') : { default: {}, server: {} }

document.documentElement.lang = lang

function fill(value, args) {
  if (typeof value === 'function') return value(...args)
  return value.replace(/\{(\d)\}/g, (_, i) => (args[i] || args[i] === 0 ? args[i] : ''))
}

export function t(text, ...args) {
  return fill(en[text] ?? text, args)
}

const patterns = Object.keys(server).filter((key) => key.includes('{0}')).map((key) => ({
  value: server[key],
  regex: new RegExp(`^${key.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(.+)')}$`, 's'),
}))

export function ts(text) {
  if (lang === 'mn' || !text) return text
  const exact = server[text] ?? en[text]
  if (typeof exact === 'string') return exact
  for (const { value, regex } of patterns) {
    const match = text.match(regex)
    if (match) return fill(value, match.slice(1).map(ts))
  }
  return text
}

export function switchLang() {
  localStorage.setItem('lang', lang === 'en' ? 'mn' : 'en')
  window.location.reload()
}
