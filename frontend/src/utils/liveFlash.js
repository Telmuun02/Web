const WINDOW_MS = 800
let armedUntil = 0

export function armFlash() {
  armedUntil = Date.now() + WINDOW_MS
}

export function armed() {
  return Date.now() <= armedUntil
}
