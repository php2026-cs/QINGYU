import { supported } from './terrain.js'
// Upright bodies use feet coordinates. Resolve in obstacle-local space.
export const solids = []
export function solid(x, z, r, top, depth = 0, angle = 0) {
  const body = {
    x,
    z,
    r,
    top,
    depth,
    c: Math.cos(angle),
    s: Math.sin(angle),
    bound: Math.hypot(r, depth),
  }
  solids.push(body)
  return body
}
export function contact(p, b, r) {
  const dx = p.x - b.x,
    dz = p.z - b.z
  if (Math.abs(dx) > b.bound + r || Math.abs(dz) > b.bound + r) return
  let x = dx * b.c - dz * b.s,
    z = dx * b.s + dz * b.c
  if (b.depth) {
    const u = Math.abs(x) - b.r,
      v = Math.abs(z) - b.depth
    if (u <= 0 && v <= 0) {
      if (u > v) {
        r -= u
        x = Math.sign(x) || 1
        z = 0
      } else {
        r -= v
        z = Math.sign(z) || 1
        x = 0
      }
      r += 1
    } else {
      x = Math.sign(x) * Math.max(0, u)
      z = Math.sign(z) * Math.max(0, v)
    }
  } else r += b.r
  const d = Math.hypot(x, z)
  if (d >= r) return
  if (!d) return [1, 0, r]
  return [(x * b.c + z * b.s) / d, (-x * b.s + z * b.c) / d, r - d]
}
export function step(p, v, dt, r, bounce = 0) {
  const old = p.y
  v.y -= 16 * dt
  p.addScaledVector(v, dt)
  let floor = -Infinity
  if (old >= 0) {
    for (const b of solids) {
      // Stacked walkways leave clearance for the original north bridge.
      if (b.kind === 'overpass' && old < b.top - 0.32) continue
      const hit = contact(p, b, r)
      if (!hit) continue
      if (old >= b.top) {
        floor = Math.max(floor, b.top)
        continue
      }
      // Low ledges (steps, plaques, clay bridges) are walked onto rather than
      // pushed against. Taller obstacles keep their wall-like behaviour.
      if (b.top - old <= 0.32) {
        floor = Math.max(floor, b.top)
        continue
      }
      const [x, z, amount] = hit
      p.x += x * amount
      p.z += z * amount
      const impulse = (1 + bounce) * Math.min(0, v.x * x + v.z * z)
      v.x -= x * impulse
      v.z -= z * impulse
    }
    if (supported(p.x, p.z)) floor = Math.max(floor, 0)
  }
  if (p.y > floor) return false
  p.y = floor
  v.y = v.y < -1 ? -v.y * bounce : 0
  if (bounce) {
    const drag = Math.exp(-dt * 6)
    v.x *= drag
    v.z *= drag
  }
  return v.y === 0
}
