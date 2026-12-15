import * as T from 'three'
import { palette } from '../config/palette'
import { scene } from '../scene/world'
export const tau = 2 * Math.PI,
  updates = [],
  parts = []
export function place(p, o, x, y, z) {
  p.add(o)
  o.position.set(x, y, z)
  return o
}
export const group = (p = scene, x = 0, y = 0, z = 0) =>
  place(p, new T.Group(), x, y, z)
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 24, 16),
  geos = {},
  mats = {}
export function mesh(p, geo, c, x, y, z) {
  const mat = c.isMaterial
    ? c
    : (mats[c] ??= new T.MeshLambertMaterial({ color: palette[c] || c }))
  const o = place(p, new T.Mesh(geo, mat), x, y, z)
  o.castShadow = o.receiveShadow = true
  return o
}
export function box(p, c, x, y, z, w, h, d) {
  const o = mesh(p, cube, c, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function ball(p, c, x, y, z, r) {
  const o = mesh(p, sphere, c, x, y, z)
  o.scale.setScalar(r)
  return o
}
export function cyl(p, c, x, y, z, r, h, top = r, n = 32) {
  const key = n + '_' + top / r
  const o = mesh(
    p,
    (geos[key] ??= new T.CylinderGeometry(top / r, 1, 1, n)),
    c,
    x,
    y,
    z,
  )
  o.scale.set(r, h, r)
  return o
}
export function hoop(p, c, x, y, z, r, t) {
  return mesh(p, new T.TorusGeometry(r, t, 8, 96), c, x, y, z)
}
export function glow(c, strength = 1.65, opacity = 1) {
  return new T.MeshBasicMaterial({
    color: new T.Color(palette[c] || c).multiplyScalar(strength),
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
  })
}
export const shine = glow('gold', 2.2)
export function part(x, y, z) {
  const o = group(scene, x, y, z)
  parts.push({ o, y })
  return o
}
export function tree(p, x, y, z, h) {
  const o = group(p, x, y, z)
  cyl(o, 'berry', 0, h * 0.25, 0, 0.045 * h, h * 0.5)
  cyl(o, 'teal', 0, h * 0.68, 0, h * 0.245, h, 0.015, 12)
  cyl(o, 'green', 0, h * 0.94, 0, h * 0.155, h * 0.58, 0, 12)
  updates.push((t) => (o.rotation.z = Math.sin(t * 1.1 + x) * 0.045))
}
export function arch(p, x, y, z, w, h, d, c = 'cream', th = 0.34) {
  const r = w / 2 - th,
    s = new T.Shape(),
    k = h - r - th
  s.moveTo(-w / 2, 0)
  s.lineTo(-r, 0)
  s.lineTo(-r, k)
  s.absarc(0, k, r, Math.PI, 0, true)
  s.lineTo(r, 0)
  s.lineTo(w / 2, 0)
  s.lineTo(w / 2, h)
  s.lineTo(-w / 2, h)
  s.closePath()
  return mesh(
    p,
    new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }),
    c,
    x,
    y,
    z - d / 2,
  )
}
// Batch fixed siblings while retaining each animated parent's transform.
export function batch(p) {
  for (const o of [...p.children]) if (o.isGroup) batch(o)
  const sets = new Map()
  for (const o of p.children) {
    if (!o.isMesh || o.userData.dynamic) continue
    const k = o.geometry.uuid + o.material.uuid
    if (!sets.has(k)) sets.set(k, [])
    sets.get(k).push(o)
  }
  for (const list of sets.values())
    if (list.length >= 3) {
      const o = new T.InstancedMesh(
        list[0].geometry,
        list[0].material,
        list.length,
      )
      o.castShadow = o.receiveShadow = true
      list.forEach((m, i) => {
        m.updateMatrix()
        o.setMatrixAt(i, m.matrix)
        p.remove(m)
      })
      p.add(o)
    }
}
