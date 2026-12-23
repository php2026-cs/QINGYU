export const names = [
  '初遇码头',
  '心情花园',
  '云间咖啡馆',
  '回忆森林',
  '星轨天台',
  '晴屿灯塔',
  '造物主岛',
]
export const islands = [
  [0, 27],
  [-24, 14],
  [-24, -14],
  [0, -28],
  [24, -14],
  [24, 14],
  [0, 0],
].map(([x, z], i) => ({
  x,
  z,
  r: i === 6 ? 10 : 8.4,
  yaw: i === 6 ? 0 : Math.atan2(-x, -z),
}))
export const spans = islands.slice(0, 6).map((p, i) => {
  const len = Math.hypot(p.x, p.z)
  return { p, i, j: 6, len, ux: -p.x / len, uz: -p.z / len, width: 2.65 }
})
// A small reward islet west of the main island. It is reached by placing a
// certified floating clay work across the gap like a raft.
export const annex = { x: -13.45, z: 0.9, r: 2.85 }
export function local(i, x, z) {
  const p = islands[i],
    c = Math.cos(p.yaw),
    s = Math.sin(p.yaw)
  return [p.x + x * c + z * s, p.z - x * s + z * c]
}
export function islandAt(x, z) {
  if (Math.hypot(x - annex.x, z - annex.z) <= annex.r) return 6
  return islands.findIndex((p) => Math.hypot(x - p.x, z - p.z) <= p.r)
}
export function supported(x, z) {
  return (
    islandAt(x, z) >= 0 ||
    spans.some(({ p, ux, uz, len, width }) => {
      const dx = x - p.x,
        dz = z - p.z,
        s = dx * ux + dz * uz
      return s >= 0 && s <= len && Math.abs(dx * uz - dz * ux) <= width / 2
    })
  )
}
