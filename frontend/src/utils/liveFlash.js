/**
 * LiveFlash-ийн "бэлэн" цонх — useApi live өгөгдөл ирэхэд armFlash(), LiveFlash armed()-ээр шалгана
 *
 * armFlash() - дараагийн ~0.8 сек DOM өөрчлөлтийг гэрэлтүүлнэ
 * armed() - одоо гэрэлтүүлэх цонх нээлттэй эсэх
 */

const WINDOW_MS = 800
let armedUntil = 0

export function armFlash() {
  armedUntil = Date.now() + WINDOW_MS
}

export function armed() {
  return Date.now() <= armedUntil
}
