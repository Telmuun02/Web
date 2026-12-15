/**
 * Тавилгын хэмжээ (size), өрөөнд багтах эсэх (fits).
 * Ашигладаг газрууд:
 * components/Room/RoomScene
 * pages/resident/Room
 */

export const SIZE = 8

export function size(f, rotation) {
  const w = f?.w ?? 1
  const d = f?.d ?? 1
  return rotation % 2 ? { w: d, d: w } : { w, d }
}

function cells(it, catalog) {
  const { w, d } = size(catalog.find((c) => c.key === it.item), it.rotation)
  const list = []
  for (let dx = 0; dx < w; dx++) for (let dz = 0; dz < d; dz++) list.push([it.x + dx, it.z + dz])
  return list
}

export function fits(item, items, catalog) {
  const taken = new Set(items.filter((o) => o.id !== item.id).flatMap((o) => cells(o, catalog).map((c) => c.join(','))))
  return cells(item, catalog).every(([x, z]) => x >= 0 && z >= 0 && x < SIZE && z < SIZE && !taken.has(`${x},${z}`))
}
