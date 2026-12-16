// Landmarks and traveller adapted from islands/world.js.
import * as T from 'three'
import { scene } from './sky'
import { islands, spans } from './terrain'
const points = islands.map((p) => new T.Vector3(p.x, 0, p.z))
const V = (...a) => new T.Vector3(...a),
  pi = Math.PI,
  tau = pi * 2,
  sin = Math.sin,
  cos = Math.cos,
  clamp = T.MathUtils.clamp,
  lerp = T.MathUtils.lerp
const ivory = 0xfffaeb,
  cream = 0xffe8ce,
  coral = 0xf4a993,
  rose = 0xf5c3ba,
  red = 0xc97575,
  plum = 0x8b6572,
  gold = 0xe9ad65,
  green = 0x9ccfbe,
  teal = 0x529e9d,
  mint = 0xb1d9d3,
  blue = 0xb7cddf,
  lilac = 0xc8bddd,
  violet = 0x968aac,
  brown = 0x855960
const staticRoot = new T.Group()
scene.add(staticRoot)
const group = (p, x = 0, y = 0, z = 0) => {
    let g = new T.Group()
    p.add(g)
    g.position.set(x, y, z)
    return g
  },
  materials = new Map(),
  geos = new Map(),
  anims = [],
  glow = new T.MeshBasicMaterial({ color: 0xfff3af }),
  white = new T.MeshBasicMaterial({ color: 0xfffcdf })
function mat(c) {
  if (c.isMaterial) return c
  if (!materials.has(c))
    materials.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.88 }))
  return materials.get(c)
}
function geo(k, make) {
  if (!geos.has(k)) geos.set(k, make())
  return geos.get(k)
}
function mesh(p, g, c, x, y, z, a = 1, b = 1, d = 1) {
  let m = new T.Mesh(g, mat(c))
  p.add(m)
  m.position.set(x, y, z)
  m.scale.set(a, b, d)
  return m
}
const box = (p, c, x, y, z, a, b, d) =>
    mesh(
      p,
      geo('b', () => new T.BoxGeometry()),
      c,
      x,
      y,
      z,
      a,
      b,
      d,
    ),
  ball = (p, c, x, y, z, a, b = a, d = a) =>
    mesh(
      p,
      geo('s', () => new T.SphereGeometry(1, 32, 20)),
      c,
      x,
      y,
      z,
      a,
      b,
      d,
    ),
  gem = (p, c, x, y, z, a, b = a, d = a) =>
    mesh(
      p,
      geo('o', () => new T.OctahedronGeometry()),
      c,
      x,
      y,
      z,
      a,
      b,
      d,
    ),
  cyl = (p, c, x, y, z, r, h, rt = r, n = 32) =>
    mesh(
      p,
      geo(
        'c' + [Math.round((rt / r) * 100), n],
        () => new T.CylinderGeometry(rt / r, 1, 1, n),
      ),
      c,
      x,
      y,
      z,
      r,
      h,
      r,
    ),
  ring = (p, c, x, y, z, r, w = 0.03, arc = tau) =>
    mesh(
      p,
      geo('r' + [r, w, arc], () => new T.TorusGeometry(r, w, 6, 56, arc)),
      c,
      x,
      y,
      z,
    ),
  flatRing = (...a) => {
    let o = ring(...a)
    o.rotation.x = pi / 2
    return o
  },
  line = (p, c, a, b, w = 0.024) => {
    let m = cyl(
      p,
      c,
      ...a.clone().lerp(b, 0.5).toArray(),
      w,
      a.distanceTo(b),
      w,
      7,
    )
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
    return m
  }
const shade = new T.MeshBasicMaterial({
  color: 0x833559,
  transparent: true,
  opacity: 0.12,
  depthWrite: false,
})
function shadow(p, x, z, r, d = r, y = 0.02) {
  ball(p, shade, x, y, z, r, 0.009, d)
}
function gate(p, col, x, z, w, h, depth, opening, spring, angle = 0) {
  const g = group(p, x, 0, z)
  g.rotation.y = angle
  const shape = new T.Shape()
  shape.moveTo(-w / 2, 0)
  shape.lineTo(-opening, 0)
  shape.lineTo(-opening, spring)
  shape.absarc(0, spring, opening, pi, 0, true)
  shape.lineTo(opening, 0)
  shape.lineTo(w / 2, 0)
  shape.lineTo(w / 2, h)
  shape.lineTo(-w / 2, h)
  shape.closePath()
  mesh(
    g,
    new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 36,
    }),
    col,
    0,
    0,
    -depth / 2,
  )
  return g
}
function cypress(p, x, z, h, c = teal) {
  const g = group(p, x, 0, z)
  cyl(g, 0x976b66, 0, h * 0.123, 0, h * 0.022, h * 0.246, h * 0.014)
  let profile = [
    [0, 0.21],
    [0.064, 0.218],
    [0.105, 0.26],
    [0.12, 0.37],
    [0.109, 0.52],
    [0.077, 0.73],
    [0.038, 0.91],
    [0.012, 0.982],
    [0, 1],
  ]
  mesh(
    g,
    geo(
      'leaf',
      () =>
        new T.LatheGeometry(
          new T.SplineCurve(
            profile.map(([a, b]) => new T.Vector2(a, b)),
          ).getPoints(40),
          40,
        ),
    ),
    c,
    0,
    0,
    0,
    h,
    h,
    h,
  )
}
function stair(p, x, z, n, width, step, height, angle, c = ivory) {
  const g = group(p, x, 0, z)
  g.rotation.y = angle
  for (let i = 0; i < n; i++)
    box(
      g,
      c,
      0,
      (height * (i + 1)) / 2,
      -step * (i + 0.5),
      width,
      height * (i + 1),
      step + 0.001,
    )
  return g
}
const bases = points.map((pt) => group(staticRoot, ...pt.toArray()))
const glowOrb = (g, x, y, z, r) => ball(g, white, x, y, z, r)
// Departure: a single peach portal, with a floating seed of light.
{
  const p = bases[0],
    wall = gate(p, coral, 0, -1.1, 3.02, 4.06, 0.72, 0.94, 1.98, -0.49)
  glowOrb(wall, 0, 1.9, 0, 0.31)
  cypress(p, 1.9, 0.38, 2.08)
  flatRing(p, 0xeab999, 0, 0.012, 0.52, 0.85, 0.02)
}
// A quiet garden. The petals unfurl around a single gold centre.
let buds = []
{
  const p = bases[1]
  cypress(p, -1.96, -0.47, 3.88)
  cypress(p, -0.83, -1.88, 2.52, green)
  cypress(p, 1.91, -1.13, 1.86, green)
  for (let i = 0; i < 9; i++) {
    let a = (i - 4) * 0.308,
      x = 2.81 * sin(a),
      z = 2.81 * cos(a)
    let sprout = group(scene, points[1].x + x, 0, points[1].z + z)
    cyl(sprout, teal, 0, 0.26, 0, 0.018, 0.52)
    let leaf = ball(sprout, green, 0.065, 0.24, 0, 0.045, 0.129, 0.031)
    leaf.rotation.z = -0.64
    let head = group(sprout, 0, 0.54, 0)
    buds.push(head)
    head.rotation.x = -0.56
    head.rotation.y = a * 0.68
    for (let j = 0; j < 5; j++) {
      let b = (j * tau) / 5
      let petal = ball(
        head,
        i % 3 === 1 ? ivory : 0xf69e91,
        0.105 * sin(b),
        0.105 * cos(b),
        0,
        0.078,
        0.132,
        0.039,
      )
      petal.rotation.z = -b
    }
    ball(head, gold, 0, 0, 0.043, 0.065)
  }
}
// Cafe: one shallow dome, a shaded porch, one table and two cups.
{
  const p = bases[2],
    house = group(p, -0.57, 0, -1.24)
  house.rotation.y = 0.44
  gate(house, 0xf3bdae, 0, 0.43, 2.98, 2.69, 1.66, 0.65, 1.26)
  box(house, 0x789698, 0, 1.21, -0.44, 2.96, 2.42, 0.08)
  mesh(
    house,
    new T.SphereGeometry(1, 48, 24, 0, tau, 0, pi / 2),
    green,
    0,
    2.68,
    0.39,
    1.46,
    1.34,
    1.46,
  )
  cyl(house, gold, 0, 4.18, 0.39, 0.035, 0.38)
  ball(house, gold, 0, 4.39, 0.39, 0.102)
  cypress(p, -2.25, -0.16, 2.27, teal)
  let table = group(p, 1.73, 0, 1.25)
  cyl(table, teal, 0, 0.39, 0, 0.13, 0.78)
  cyl(table, ivory, 0, 0.79, 0, 0.56, 0.1)
  for (let k of [-1, 1]) {
    cyl(table, rose, 0.24 * k, 0.93, 0, 0.091, 0.18, 0.12)
    cyl(table, brown, 0.24 * k, 1.023, 0, 0.096, 0.005)
  }
}
// Forest: a flight of stairs and a narrow door framing a crescent.
{
  const p = bases[3],
    g = group(p, 0, 0, -0.14)
  g.rotation.y = -0.26
  stair(g, 0, 0.1, 6, 1.62, 0.27, 0.165, 0)
  const moon = group(g, 0, 0.99, -1.98)
  gate(moon, 0x92c7be, 0, 0, 2.86, 3.94, 0.94, 0.85, 1.96)
  box(g, 0x92c7be, 0, 0.5, -1.99, 2.86, 1, 0.94)
  ring(moon, white, 0, 1.8, 0, 0.39, 0.058, pi * 1.43).rotation.z = 0.7
  for (let [x, z, h, c] of [
    [-2.12, -0.34, 3.18, teal],
    [-1.42, 0.05, 1.84, green],
    [1.68, -1.82, 3.68, teal],
    [2.24, -0.38, 2.17, green],
  ])
    cypress(p, x, z, h, c)
}
// Observatory: one slow orbit and an off-centre moon.
let astro = group(scene, points[4].x, 2.45, points[4].z - 0.98)
{
  let p = bases[4]
  cyl(p, lilac, 0, 0.39, -0.98, 0.91, 0.78)
  ring(astro, gold, 0, 0, 0, 1.64, 0.065)
  glowOrb(astro, 0, 0, 0, 0.67)
  ball(astro, coral, 1.64, 0, 0, 0.204)
  cypress(p, 2.04, 0.08, 1.57, green)
  flatRing(p, lilac, 0, 0.02, -0.15, 2.36, 0.031)
}
// Lighthouse: a faceted shaft, an open lantern and a jade roof.
{
  const p = bases[5],
    g = group(p, 0.94, 0, -0.59)
  g.rotation.y = 0.58
  box(g, 0xf3b4a0, 0, 2.31, 0, 2.45, 4.62, 2.45)
  for (let k of [0, 1]) {
    let side = group(g)
    side.rotation.y = (-k * pi) / 2
    box(side, 0x945e71, 0, 2.93, 1.227, 0.21, 1.59, 0.012)
  }
  box(g, ivory, 0, 4.73, 0, 2.77, 0.22, 2.77)
  for (let x of [-1, 1])
    for (let z of [-1, 1]) box(g, ivory, x, 5.66, z, 0.18, 1.66, 0.18)
  glowOrb(g, 0, 5.65, 0, 0.53)
  cyl(g, teal, 0, 7.37, 0, 2.06, 1.8, 0.001, 4).rotation.y = pi / 4
  cyl(g, gold, 0, 8.41, 0, 0.03, 0.46)
  ball(g, gold, 0, 8.69, 0, 0.11)
  cypress(p, -1.84, 0.16, 2.31)
  cypress(p, -1.96, 0.95, 1.39)
}
const hero = group(scene),
  body = group(hero),
  feet = [],
  arms = []
let shadowFoot = group(hero)
shadow(shadowFoot, 0, 0.03, 0.43, 0.31)
for (let k of [-1, 1]) {
  feet.push(ball(hero, brown, k * 0.151, 0.138, 0.01, 0.126, 0.135, 0.17))
  arms.push(ball(body, cream, k * 0.332, 0.57, 0, 0.108, 0.197, 0.12))
  ball(body, ivory, k * 0.302, 1.337, 0, 0.144, 0.155, 0.12)
  ball(body, rose, k * 0.312, 1.35, 0.061, 0.089, 0.089, 0.081)
}
cyl(body, coral, 0, 0.52, 0, 0.393, 0.664, 0.21, 24)
cyl(body, cream, 0, 0.215, 0, 0.398, 0.067, 0.389)
ball(body, 0xb94f5c, 0, 0.815, 0, 0.379, 0.122, 0.353)
ball(body, ivory, 0, 1.107, 0, 0.466, 0.411, 0.428)
ball(body, 0xc98c63, 0, 1.07, 0.21, 0.39, 0.306, 0.292)
for (let k of [-1, 1]) {
  ball(body, 0x472d45, k * 0.158, 1.11, 0.475, 0.036, 0.047, 0.03)
  ball(body, rose, k * 0.243, 1.038, 0.425, 0.052, 0.029, 0.03)
  ball(body, ivory, k * 0.055, 1.021, 0.486, 0.09, 0.074, 0.055)
}
ball(body, 0x583047, 0, 1.057, 0.538, 0.048, 0.03, 0.033)
ball(body, gold, 0, 0.764, 0.349, 0.065)
let scarf = group(body, 0, 0.78, -0.34)
box(scarf, red, -0.16, -0.145, -0.105, 0.133, 0.4, 0.079).rotation.x = 0.49
ball(body, teal, 0, 0.54, -0.295, 0.235, 0.244, 0.132)
box(body, green, 0, 0.61, -0.4, 0.366, 0.133, 0.06)
gem(body, gold, 0, 0.56, -0.44, 0.053, 0.067, 0.018)
ball(body, brown, 0, 0.29, -0.396, 0.134, 0.127, 0.231)
let halo = flatRing(body, gold, 0, 1.652, 0, 0.253, 0.021)
gem(body, glow, 0, 1.66, 0, 0.047, 0.111, 0.047)
export { group, box, cyl, ring, ball, hero, body, feet, arms, shadowFoot }
const navy = 0x446498
for (const [i, { r }] of islands.entries()) {
  const p = bases[i],
    color = [coral, rose, blue, mint, lilac, coral, mint][i]
  cyl(p, ivory, 0, -0.16, 0, r, 0.32)
  cyl(p, gold, 0, -0.39, 0, r - 0.08, 0.14)
  cyl(p, color, 0, -1, 0, r - 0.45, 1.12, r - 0.08)
  cyl(p, color, 0, -4.16, 0, 0.25, 5.2, r - 0.45, 12)
  flatRing(p, 0xefd4ac, 0, 0.008, 0, r - 0.35, 0.038)
  for (let k = 0; k < 18; k++) {
    const a = (k * tau) / 18
    gem(
      p,
      gold,
      (r - 0.35) * sin(a),
      0.01,
      (r - 0.35) * cos(a),
      0.105,
      0.016,
      0.105,
    )
  }
}
for (const [k, { p, ux, uz, len, width, i, j }] of spans.entries()) {
  const g = group(staticRoot, p.x, 0, p.z)
  g.rotation.y = Math.atan2(ux, uz)
  const from = islands[i].r - 0.32,
    to = len - islands[j].r + 0.32,
    d = to - from,
    z = (from + to) / 2
  box(g, cream, 0, -0.16 - k * 0.001, z, width, 0.29, d)
  box(g, [mint, lilac, rose][k % 3], 0, -0.44, z, width - 0.09, 0.3, d)
  for (const sign of [-1, 1])
    box(
      g,
      gold,
      sign * (width / 2 - 0.08),
      -0.062 - k * 0.001,
      z,
      0.08,
      0.106,
      d,
    )
  for (let h = 0; h < d; h += 0.75)
    box(g, ivory, 0, -0.048 - k * 0.001, from + h, width - 0.34, 0.074, 0.044)
}
const home = bases[6]
flatRing(home, gold, 0, 0.01, 0, 2, 0.035)
flatRing(home, rose, 0, 0.01, 0, 2.18, 0.06)
const cottage = group(home, -3.35, 0, -3.6)
cottage.rotation.y = 0.46
cyl(cottage, 0xffd4ad, 0, 1.25, 0, 2, 2.5)
cyl(cottage, coral, 0, 0.17, 0, 2.09, 0.34)
cyl(cottage, navy, 0, 2.55, 0, 2.35, 0.22)
ball(cottage, 0x689bc6, 0, 2.65, 0, 2.3, 1.72, 2.3)
for (const s of [-1, 1]) {
  ball(cottage, navy, s * 0.43, 4.67, 0, 0.61, 0.23, 0.24).rotation.z = s * 0.62
  const port = group(cottage)
  port.rotation.y = s * 0.9
  ring(port, gold, 0, 1.36, 1.98, 0.42, 0.09)
  ball(port, glow, 0, 1.36, 1.97, 0.42, 0.42, 0.066)
  box(port, ivory, 0, 1.36, 2.05, 0.05, 0.74, 0.05)
}
box(cottage, navy, 0, 0.78, 2, 1.27, 1.56, 0.15)
ball(cottage, navy, 0, 1.56, 2, 0.636, 0.636, 0.084)
ring(cottage, gold, 0, 1.55, 2.1, 0.26, 0.04)
ball(cottage, glow, 0.39, 0.8, 2.13, 0.08)
for (let i = 0; i < 4; i++)
  cyl(cottage, i % 2 ? ivory : rose, 0, 0.024, 2.4 + i * 0.61, 0.33, 0.05)
for (const [x, z, h] of [
  [-6, -3, 3.5],
  [-5.8, -1.9, 2.1],
  [5.8, -4, 3.6],
  [6, -3, 2.4],
  [2, -6, 3.2],
  [-1.2, -6.4, 3.9],
  [-6, 3.5, 2.6],
  [6, 3.8, 2.7],
]) {
  cypress(home, x, z, h)
  shadow(home, x, z, 0.6)
  for (let n = 0; n < 6; n++)
    ball(
      home,
      n % 2 ? green : teal,
      x + 0.48 * sin(n),
      0.21,
      z + 0.48 * cos(n),
      0.31,
    )
}
const pit = group(home, -3.45, 0, 1.12)
cyl(pit, coral, 0, 0.12, 0, 1.22, 0.24)
for (let i = 0; i < 12; i++)
  ball(
    pit,
    i % 2 ? cream : rose,
    1.13 * sin((i * pi) / 6),
    0.19,
    1.13 * cos((i * pi) / 6),
    0.37,
    0.26,
    0.36,
  )
for (let i = 0; i < 7; i++)
  ball(
    pit,
    i % 2 ? 0xdf8668 : 0xeb9b78,
    0.58 * sin(i),
    0.29,
    0.55 * cos(i),
    0.47,
    0.28,
    0.46,
  )
const shovel = group(pit, -0.52, 0.36, 0)
shovel.rotation.z = 0.49
box(shovel, brown, 0, 0.6, 0, 0.09, 1.18, 0.09)
ring(shovel, gold, 0, 1.24, 0, 0.16, 0.052)
box(shovel, blue, 0, 0.14, 0, 0.38, 0.42, 0.1)
const bench = group(home, 3.45, 0, 1.12)
cyl(bench, teal, 0, 0.49, 0, 0.7, 0.98, 0.47)
cyl(bench, gold, 0, 1, 0, 1, 0.18)
cyl(bench, ivory, 0, 1.12, 0, 1, 0.12)
cyl(bench, navy, 0, 1.23, 0, 0.57, 0.12)
ball(bench, coral, 0, 1.41, 0, 0.38, 0.27, 0.38)
for (let i = 0; i < 6; i++)
  ball(
    bench,
    [red, coral, gold, green, blue, lilac][i],
    0.79 * sin(i * 0.52),
    1.22,
    0.79 * cos(i * 0.52),
    0.096,
    0.06,
    0.096,
  )
export const cabinet = group(home, 3.5, 0, -3.5)
cabinet.rotation.y = -0.48
box(cabinet, navy, 0, 1.47, -0.44, 3.56, 2.94, 0.18)
for (const s of [-1, 1]) box(cabinet, teal, 1.72 * s, 1.5, 0, 0.13, 3, 0.94)
for (let i = 0; i < 4; i++)
  box(cabinet, cream, 0, 0.18 + i * 0.94, 0, 3.68, 0.117, 1.05)
for (const s of [-1, 0, 1]) ball(cabinet, glow, s, 3.11, 0, 0.098)
for (let i = 0; i < 65; i++) {
  const a = i * 2.4,
    r = 32 + (i % 15)
  ball(
    staticRoot,
    ivory,
    r * sin(a),
    -5 + (i % 7) * 1.05,
    r * cos(a),
    2 + (i % 5),
    0.68,
    2.6,
  )
}
ring(staticRoot, glow, 8, 6, -33, 6, 0.073)
ring(staticRoot, gold, 8, 6, -33, 6.5, 0.034)
const dust = new T.BufferGeometry()
dust.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    Array.from(
      { length: 1500 },
      (_, i) => (Math.random() - 0.5) * (i % 3 === 1 ? 15 : 55),
    ),
    3,
  ),
)
const stars = new T.Points(
  dust,
  new T.PointsMaterial({ color: 0xfff0b9, size: 0.064 }),
)
scene.add(stars)
// Static island geometry shares draw calls across all seven locations.
staticRoot.updateMatrixWorld(true)
const buckets = new Map()
staticRoot.traverse((o) => {
  if (!o.isMesh) return
  const key = o.geometry.uuid + o.material.uuid
  if (!buckets.has(key)) buckets.set(key, [])
  buckets.get(key).push(o)
})
for (const list of buckets.values()) {
  const m = new T.InstancedMesh(list[0].geometry, list[0].material, list.length)
  list.forEach((o, i) => {
    m.setMatrixAt(i, o.matrixWorld)
    o.removeFromParent()
  })
  m.castShadow = m.receiveShadow = !m.material.transparent
  scene.add(m)
}
export function breeze(t) {
  stars.rotation.y = t * 0.019
  stars.position.y = sin(t * 0.6) * 0.46
  astro.rotation.y = t * 0.32
  buds.forEach((o, i) => (o.rotation.z = 0.13 * sin(i + t)))
}
