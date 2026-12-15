import * as T from 'three'
import { group, box, cyl, ball, shine, updates } from '../objects/shapes'
import { steps } from '../objects/palace'
export const gates = [false, false],
  targets = []
const vec = (...p) => new T.Vector3(...p)
export function target(o, action, drag) {
  const item = { o, action, drag }
  targets.push(item)
  return item
}
const clear = new T.MeshBasicMaterial({ visible: false })
function node(p, w, d, prev, gate, center = p) {
  const v = { p: vec(...p), edges: [] }
  if (prev) {
    v.edges.push([prev, gate])
    prev.edges.push([v, gate])
  }
  if (w) {
    const hit = box(group(), clear, ...center, w, 0.1, d)
    hit.castShadow = false
    target(hit, null).node = v
  }
  return v
}
const home = node([-0.9, 2, 2.62], 4, 4)
const west = node([-4, 2, 2], 2, 5, home)
const crossing = node([-6.5, 2, 2], 3, 1.6, west, 0)
node([-8.88, 2, 2.49], 4, 4, crossing, 0, [-10, 2, 2])
let v = node([-4, 2, 0.44], 0, 0, west)
for (const p of steps) v = node(p, 0.91, 0.79, v)
node([-6.7, 7, -2], 2.2, 2.3, v)
v = node([0.9, 2, 4], 1, 2, home)
for (let i = 1; i <= 12; i++)
  v = node([1 + (i - 0.5) / 3, 2 + i / 6, 4], 0.34, 1.8, v)
v = node([7, 4, 4], 4, 4, v)
v = node([6.26, 4, 0.5], 2.3, 3, v, 1)
node([7.41, 4, -2.05], 4, 4, v, 1, [7, 4, -3])
export function route(from, to) {
  const queue = [[from, []]],
    seen = new Set([from])
  for (const [cur, path] of queue) {
    if (cur === to) return path
    for (const [next, id] of cur.edges)
      if (!seen.has(next) && (id === undefined || gates[id])) {
        seen.add(next)
        queue.push([next, [...path, next]])
      }
  }
  return null
}
export const doll = group()
doll.position.copy(home.p)
const body = group(doll)
cyl(body, 'coral', 0, 0.5, 0, 0.39, 0.84, 0.165)
cyl(body, 'pink', 0, 0.61, 0, 0.42, 0.67, 0.15)
ball(body, 'ivory', 0, 1.13, 0, 0.328)
for (const s of [-1, 1]) {
  ball(body, '#4d324f', s * 0.117, 1.12, 0.299, 0.034)
  ball(body, 'berry', s * 0.145, 0.095, 0, 0.102)
}
cyl(body, shine, 0, 1.34, 0, 0.414, 0.076)
cyl(body, 'gold', 0, 1.59, 0, 0.313, 0.47, 0.02)
ball(body, shine, 0, 1.84, 0, 0.072)
body.rotation.y = 0.65
let at = home,
  path = [],
  progress = 0,
  energy = 0
export function walk(dest) {
  const next = route(path[0] || at, dest)
  if (!next) return false
  path = path.length ? [path[0], ...next] : next
  return true
}
export function busy(id) {
  return [at, ...path].some(
    (v) =>
      v.edges.some((e) => e[1] === id) &&
      v.edges.length === 2 &&
      v.edges.every((e) => e[1] === id),
  )
}
updates.push((t, dt) => {
  energy = T.MathUtils.damp(energy, +!!path.length, 8, dt)
  const beat = Math.abs(Math.sin(t * 8)) * energy
  if (path.length) {
    const end = path[0].p,
      start = at.p
    progress = Math.min(
      1,
      progress + (dt * (1 + energy * 1.85)) / start.distanceTo(end),
    )
    const u =
      path.length === 1
        ? progress * (1 + progress - progress * progress)
        : progress
    doll.position.lerpVectors(start, end, u)
    const angle = Math.atan2(end.x - start.x, end.z - start.z) - body.rotation.y
    body.rotation.y +=
      Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 11))
    if (progress === 1) {
      at = path.shift()
      progress = 0
    }
  }
  body.position.y = beat * 0.12
  const k = 0.024 * Math.sin(t * 2.4) + 0.1 * beat - 0.05 * energy
  body.scale.set(1 - k * 0.45, 1 + k, 1 - k * 0.45)
})
