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
  [0, 19],
  [-19, 9],
  [-17, -11],
  [0, -21],
  [18, -11],
  [19, 11],
  [0, 0],
].map(([x, z], i) => ({ x, z, r: [4.3, 4.9, 4.5, 4.7, 4.4, 4.2, 8.6][i] }))
export const spans = []
for (const [i, p] of islands.entries())
  for (let j = i + 1; j < 7; j++) {
    const q = islands[j],
      dx = q.x - p.x,
      dz = q.z - p.z,
      len = Math.hypot(dx, dz)
    spans.push({
      i,
      j,
      p,
      ux: dx / len,
      uz: dz / len,
      len,
      width: j === 6 ? 1.95 : 1.42,
    })
  }
export function islandAt(x, z) {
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
