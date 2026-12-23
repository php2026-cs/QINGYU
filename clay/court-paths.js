import { solid } from './physics.js'
import { islands, local } from './terrain.js'
import routes from './models/courts.json' with { type: 'json' }

export const courts = [
  '风帆回廊',
  '雨露花阶',
  '琥珀长街',
  '月影书廊',
  '子午星台',
  '潮汐钟庭',
  '日轮天街',
]
const walks = []
export function addCourts() {
  routes.forEach((route, i) => {
    for (const [x, z, w, d, y, type] of route) {
      const b = solid(...local(i, x, z), w / 2, y, d / 2, islands[i].yaw)
      b.court = i
      b.kind = type
      if (type !== 'wall') walks.push(b)
    }
  })
}

export function courtLocation(p) {
  if (p.y < 0.15) return
  for (const b of walks) {
    const x = p.x - b.x,
      z = p.z - b.z
    if (
      Math.abs(p.y - b.top) < 0.4 &&
      Math.abs(x * b.c - z * b.s) < b.r + 0.34 &&
      Math.abs(x * b.s + z * b.c) < b.depth + 0.34
    )
      return b.kind === 'summit'
        ? ['帆影亭', '听雨台', '晚茶亭', '月读庭', '天球庭', '候潮亭'][b.court]
        : courts[b.court]
  }
}

// Reuse the walkable footprints so new terraces show up on the island map.
export function courtPlan(X, Y, scale) {
  return walks
    .map((b) => {
      const w = b.r * scale,
        d = b.depth * scale
      const angle = (-islands[b.court].yaw * 180) / Math.PI
      return `<rect transform="translate(${X(b.x)} ${Y(b.z)}) rotate(${angle})" x="${-w}" y="${-d}" width="${2 * w}" height="${2 * d}" fill="#efb49c" stroke="#efb49c" stroke-width=".55"/>`
    })
    .join('')
}
