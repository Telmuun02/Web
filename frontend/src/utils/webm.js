const INFO = [0x15, 0x49, 0xa9, 0x66]
const DURATION = [0x44, 0x89, 0x88]

export function reserve(bytes) {
  const i = bytes.findIndex((_, k) => INFO.every((b, n) => bytes[k + n] === b))
  const size = bytes[i + 4] & 0x7f
  const added = DURATION.length + 8
  if (i < 0 || !(bytes[i + 4] & 0x80) || size + added > 126) return { bytes, at: 0 }

  const end = i + 5 + size
  const out = new Uint8Array(bytes.length + added)
  out.set(bytes.subarray(0, end))
  out[i + 4] = 0x80 | (size + added)
  out.set(DURATION, end)
  out.set(bytes.subarray(end), end + added)
  return { bytes: out, at: end + DURATION.length }
}

export function fill(blob, at, ms) {
  if (!at) return blob
  const value = new DataView(new ArrayBuffer(8))
  value.setFloat64(0, ms)
  return new Blob([blob.slice(0, at), value.buffer, blob.slice(at + 8)])
}
