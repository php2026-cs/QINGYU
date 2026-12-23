// Landmarks and traveller adapted from islands/world.js.
import * as T from 'three'
import { finish } from './finishes'
import { scene } from './sky'
import { solid } from './physics'
import { islands, spans, local } from './terrain'
const points = islands.map((p) => new T.Vector3(p.x, 0, p.z))
const V = (...a) => new T.Vector3(...a),
  pi = Math.PI,
  tau = pi * 2,
  sin = Math.sin,
  cos = Math.cos,
  clamp = T.MathUtils.clamp,
  lerp = T.MathUtils.lerp
const ivory = 0xe5decd,
  cream = 0xd7cbb8,
  coral = 0xc29e84,
  rose = 0xd9c6b6,
  red = 0x9e6352,
  plum = 0x514d49,
  gold = 0xafa079,
  green = 0x879385,
  teal = 0x54706b,
  mint = 0xa6b0a5,
  blue = 0x889ba0,
  lilac = 0xb7afa7,
  violet = 0x747985,
  brown = 0x665248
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
  glow = new T.MeshBasicMaterial({ color: 0xffe4b0 }),
  white = new T.MeshBasicMaterial({ color: 0xfff6de })
function mat(c) {
  if (c.isMaterial) return c
  if (!materials.has(c)) materials.set(c, finish(c))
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
  color: 0x504438,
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
          ).getPoints(18),
          16,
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
// Small wind-shaped trees. Build each crown from overlapping sprays, with
// light tips and a darker underside. All sprays share geometry and finishes.
const foliage = [0x405f51, 0x698d67, 0x8aab70, 0xb7bf86].map((c) =>
  finish(c, { leaf: true }),
)
function grove(p, x, z, h, seed) {
  const root = group(p, x, 0, z)
  const crown = geo('crown', () => {
    const g = new T.IcosahedronGeometry(1, 1)
    const a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      const v = V().fromBufferAttribute(a, i)
      v.multiplyScalar(1 + 0.15 * sin(v.x * 14 + v.z * 8) * cos(v.y * 10))
      a.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return g
  })
  const top = V(0.08 * h * cos(seed), h * 0.54, 0)
  line(root, 0x574737, V(0, 0.02, 0), top, 0.031 * h)
  for (let j = 0; j < 8; j++) {
    const a = seed + j * 2.4,
      r = h * (0.28 - 0.031 * j)
    const tip = V(r * cos(a), h * (0.55 + 0.05 * j), r * sin(a))
    const fork = top.clone().lerp(tip, 0.55)
    fork.y -= 0.26
    line(
      root,
      brown,
      top.clone().multiplyScalar(0.74 + 0.04 * j),
      fork,
      0.013 * h,
    )
    line(root, brown, fork, tip, 0.009 * h)
    for (let k = 0; k < 6; k++) {
      const t = a + k * 2.4,
        range = h * 0.103
      const c = mesh(
        root,
        crown,
        foliage[k < 2 ? 1 : 2 + (k === 5 ? 1 : 0)],
        tip.x + cos(t) * range,
        tip.y + h * (k - 2) * 0.028,
        tip.z + sin(t) * range,
        0.144 * h,
        0.089 * h,
        0.164 * h,
      )
      c.rotation.set(0.14 * sin(k), t, 0.27 * cos(k + a))
    }
  }
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4
    mesh(
      root,
      crown,
      foliage[k % 3],
      0.55 * cos(a),
      0.26,
      0.51 * sin(a),
      0.37,
      0.16 + 0.1 * sin(k + seed),
      0.32,
    )
  }
}
const contactGeo = geo('softFoot', () => {
  const g = new T.CircleGeometry(1, 36)
  const colors = []
  for (let i = 0; i < 38; i++)
    colors.push(0.08, 0.052, 0.029, i === 0 ? 0.42 : 0)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  return g
})
const occlusion = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
})
function footing(p, x, z, w, d, angle = 0) {
  const g = group(p, x, 0.044, z)
  g.rotation.y = angle
  mesh(g, contactGeo, occlusion, 0, 0, 0, w, d, 1).rotation.x = -pi / 2
}

const bases = points.map((pt) => group(staticRoot, ...pt.toArray()))
const glowOrb = (g, x, y, z, r) => ball(g, white, x, y, z, r)
// Local +Z faces the bridge. All districts share the same arrival axis.
export const accents = [coral, green, 0xb99571, 0x879995, lilac, red, blue]
const landmarks = []
const glass = new T.MeshBasicMaterial({
  color: 0xfff0a6,
  opacity: 0.14,
  transparent: true,
  depthWrite: false,
})
for (let i = 0; i < 6; i++) {
  const { x, z, yaw } = islands[i],
    p = bases[i],
    c = accents[i]
  p.rotation.y = yaw
  const fx = group(scene, x, 0, z)
  fx.rotation.y = yaw
  const block = (a, b, r, h, d) => solid(...local(i, a, b), r, h, d, yaw)
  const moving = group(fx, 0, 0, -4)
  const parts = []
  landmarks.push({ moving, parts })
  const pillar = (a, b, h) => {
    block(a, b, 0.54, h)
    cyl(p, ivory, a, h / 2, b, 0.39, h, 0.32, 12)
    for (const y of [0.19, h - 0.18]) {
      cyl(p, c, a, y, b, 0.58, 0.36, 0.58, 12)
      cyl(p, gold, a, y + 0.19, b, 0.53, 0.065)
    }
  }
  const arch = (a, b, w, h, opening, spring, color) => {
    gate(p, color, a, b, w, h, 0.8, opening, spring)
    for (const s of [-1, 1])
      block(a + (s * (w / 2 + opening)) / 2, b, (w / 2 - opening) / 2, h, 0.4)
    box(p, ivory, a, h, b, w + 0.28, 0.22, 1.12)
    box(p, gold, a, h + 0.18, b, w + 0.15, 0.11, 0.95)
    ring(p, gold, a, spring, b + 0.42, opening + 0.12, 0.07, pi)
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const a = s * (5.19 - 0.29 * k),
        b = 2.96 - k * 1.36,
        h = 2.3 + ((i + k) % 3) * 1.23
      cypress(p, a, b, h, k % 2 ? green : teal)
      block(a, b, 0.35, h)
      shadow(p, a, b, 0.58)
    }
    // Quiet asymmetry along the approaches.
    const x = s * 3.84,
      z = s > 0 ? 5.25 : 5.8
    if (s === 1 || i === 1) grove(p, x, z, 2.5 + (i % 3) * 0.29, i + s)
    else cypress(p, x, z, 3.2, teal)
    block(x, z, 0.28, 2.3)
    shadow(p, x, z, 0.5)
  }
  if (i === 0) {
    arch(0, -4, 5.6, 8.2, 1.92, 4.5, c)
    for (const s of [-1, 1]) {
      arch(s * 4.25, -3.94, 2.9, 5, 1, 2.7, rose)
      pillar(s * 2.5, -3.41, 8.5)
      gem(p, gold, s * 2.5, 9.3, -3.41, 0.36, 0.95, 0.36)
    }
    ring(p, gold, 0, 9, -4, 1.2, 0.12)
    ball(p, glow, 0, 9, -4, 0.7)
    cyl(moving, teal, 0, 0, 0, 0.62, 0.54, 1.36, 8).scale.z *= 0.5
    cyl(moving, gold, 0, 1.32, 0, 0.055, 2.64)
    for (const s of [-1, 1])
      cyl(
        moving,
        s === 1 ? ivory : rose,
        s * 0.49,
        1.31,
        0,
        0.76,
        1.8,
        0.03,
        3,
      ).scale.z *= 0.12
  } else if (i === 1) {
    for (let j = 0; j < 4; j++) {
      const b = -4.5 + j * 2
      for (const s of [-1, 1]) pillar(s * 4.9, b, 4)
      ring(p, j % 2 ? gold : teal, 0, 4, b, 4.9, 0.14, pi)
    }
    line(p, gold, V(0, 8.9, -5), V(0, 8.9, 2), 0.12)
    for (let j = -2; j <= 2; j++) {
      const a = j * 1.72,
        b = -4 + Math.abs(j) * 0.45
      block(a, b, 0.85, 0.84)
      cyl(p, rose, a, 0.4, b, 0.58, 0.8, 0.89)
      cyl(p, coral, a, 0.81, b, 0.94, 0.16)
      if (j % 2) grove(p, a, b, 4.6, j)
      else cypress(p, a, b, 4.4 + cos(j * 2), teal)
    }
  } else if (i === 2) {
    cyl(p, cream, 0, 3, -4, 3.3, 6)
    block(0, -4, 3.3, 6)
    ball(p, teal, 0, 6, -4, 3.55, 2.5, 3.55)
    for (const y of [4, 5.97]) cyl(p, gold, 0, y, -4, 3.6, 0.2)
    for (let j = -6; j <= 6; j++) {
      const a = j * 0.23,
        g = group(p, 0, 0, -4)
      g.rotation.y = a
      box(g, j % 2 ? ivory : coral, 0, 3.6, 3.62, 0.95, 0.19, 1.28).rotation.x =
        0.43

      if (j % 3 === 0) {
        box(g, plum, 0, 1.27, 3.24, 1.08, 2.54, 0.16)
        ball(g, glow, 0, 2.46, 3.26, 0.54, 0.54, 0.1)
      }
    }
    for (const s of [-1, 1]) {
      pillar(4.6 * s, -2, 4.35)
      cyl(p, c, 4.6 * s, 5.45, -2, 0.94, 2.3, 0.02)
      cyl(p, brown, 4.8 * s, 1, 1, 0.9, 0.14)
      cyl(p, gold, 4.8 * s, 0.5, 1, 0.11, 1)
      block(4.8 * s, 1, 0.9, 1.07)
    }
    cyl(p, gold, 0, 8.67, -4, 0.16, 0.68, 0.045)
  } else if (i === 3) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const h = 10.4 - j * 1.45,
          a = s * (2.9 + j * 0.84),
          b = -5 + j * 1.68
        pillar(a, b, h)
        cyl(p, teal, a, h + 1, b, 0.76, 2, 0.01, 8)
        ball(p, glow, a, h + 2, b, 0.16)
      }
    }
    arch(0, -5, 5.65, 9.3, 2.26, 5.1, mint)

    ring(moving, glow, 0, 0.38, 0, 1.12, 0.14, pi * 1.45).rotation.z = 2.4
  } else if (i === 4) {
    for (let j = -4; j <= 4; j++) {
      const a = j * 0.35,
        h = 8 - Math.abs(j)
      pillar(5.5 * sin(a), -1 - 5.5 * cos(a), h)
      cyl(p, gold, 5.5 * sin(a), h + 0.11, -1 - 5.5 * cos(a), 0.36, 0.22)
    }
    cyl(p, violet, 0, 0.95, -4, 2.24, 1.9, 1.44)
    block(0, -4, 2.24, 1.9)
    moving.position.y = 6.65
    ball(moving, glow, 0, 0, 0, 1.15)
    for (let j = 0; j < 3; j++) {
      const orbit = group(moving)
      ring(orbit, j === 1 ? ivory : gold, 0, 0, 0, 2.28 + j, 0.09)
      ball(orbit, [blue, coral, violet][j], 2.28 + j, 0, 0, 0.44 + 0.09 * j)
      parts.push(orbit)
    }
  } else {
    block(0, -4, 2.43, 15)
    for (let j = 0; j < 6; j++)
      cyl(
        p,
        j === 4 ? red : ivory,
        0,
        j * 1.75 + 0.875,
        -4,
        2.45 - j * 0.19,
        1.75,
        2.26 - j * 0.19,
        16,
      )
    for (let j = 0; j < 4; j++) {
      ball(p, plum, 0, 1.65 + j * 2.31, -1.78 - j * 0.25, 0.45, 0.65, 0.25)
      ball(p, glow, 0, 1.65 + j * 2.31, -1.63 - j * 0.25, 0.33, 0.52, 0.19)
    }
    for (const y of [10.5, 12.9]) cyl(p, teal, 0, y, -4, 2.14, 0.32)
    for (let j = 0; j < 8; j++)
      cyl(
        p,
        brown,
        1.6 * sin((j * pi) / 4),
        11.7,
        -4 + 1.6 * cos((j * pi) / 4),
        0.085,
        2.4,
      )
    cyl(p, coral, 0, 14.15, -4, 2.22, 2.52, 0.02)
    ball(p, gold, 0, 15.54, -4, 0.32)
    ball(moving, glow, 0, 11.7, 0, 1)
    const beam = cyl(moving, glass, 0, 11.7, 8, 0.42, 16, 2.1)
    beam.rotation.x = pi / 2
    parts.push(beam)
  }
}
solid(-3.35, -3.6, 2.08, 4.6)
solid(3.5, -3.5, 1.84, 3.16, 0.55, -0.48)
solid(3.45, 1.12, 0.9, 1.3)
solid(-3.45, 1.12, 1.23, 0.5)
solid(0, -1.32, 0.58, 2)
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
cyl(body, 0xc18872, 0, 0.52, 0, 0.393, 0.664, 0.21, 24)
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
const paving = finish(ivory, { paving: true })
const navy = 0x42565b
for (const [i, { r }] of islands.entries()) {
  const p = bases[i],
    color = [coral, rose, blue, mint, lilac, coral, mint][i]
  cyl(p, paving, 0, -0.16, 0, r, 0.32, r, 80)
  cyl(p, gold, 0, -0.39, 0, r - 0.08, 0.14)
  cyl(p, color, 0, -1, 0, r - 0.45, 1.12, r - 0.08)
  cyl(p, color, 0, -4.16, 0, 0.25, 5.2, r - 0.45, 12)
  flatRing(p, gold, 0, 0.01, 0, r - 0.19, 0.014)
}
for (const [k, { p, ux, uz, len, width, i, j }] of spans.entries()) {
  const g = group(staticRoot, p.x, 0, p.z)
  g.rotation.y = Math.atan2(ux, uz)
  const from = islands[i].r - 0.32,
    to = len - islands[j].r + 0.32,
    d = to - from,
    z = (from + to) / 2
  for (const s of [-1, 1]) {
    for (const b of [from + 0.22, to - 0.22]) {
      cyl(g, accents[i], 1.5 * s, 0.54, b, 0.18, 1.12)
      ball(g, glow, 1.5 * s, 1.24, b, 0.21)
      solid(...local(i, 1.5 * s, b), 0.18, 1.45)
    }
  }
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
footing(home, -3.35, -3.6, 3.48, 3.42)
footing(home, 3.5, -3.5, 3.1, 1.4, -0.48)
footing(home, -3.45, 1.12, 2.19, 2.17)
footing(home, 3.45, 1.12, 1.54, 1.52)
footing(home, 0, -1.32, 1.06, 0.71)
footing(home, 7.9, 2.4, 1.72, 1.72)
footing(home, -7.05, 0.9, 1.89, 1.89)
const cottage = group(home, -3.35, 0, -3.6)
cottage.rotation.y = 0.46
cyl(cottage, 0xdac6b0, 0, 1.25, 0, 2, 2.5)
cyl(cottage, coral, 0, 0.17, 0, 2.09, 0.34)
cyl(cottage, navy, 0, 2.55, 0, 2.35, 0.22)
ball(cottage, 0x607a79, 0, 2.65, 0, 2.3, 1.72, 2.3)
cyl(cottage, gold, 0, 2.43, 0, 2.26, 0.052)
for (let j = 0; j < 16; j++) {
  const g = group(cottage)
  g.rotation.y = (j * pi) / 8
  const rib = ring(g, navy, 0, 2.65, 0, 2.307, 0.021, pi / 2)
  rib.scale.y = 0.752
}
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
  [-4, 6, 2.6],
  [4, 6, 2.7],
]) {
  solid(x, z, 0.52, h)
  if (z === 6 || (x === -6 && z === -3) || x === 5.8)
    grove(home, x, z, h * 1.14, x)
  else cypress(home, x, z, h)
  footing(home, x, z, 1.31, 1.31)
  shadow(home, x, z, 0.6)
}
const pit = group(home, -3.45, 0, 1.12)
cyl(pit, coral, 0, 0.12, 0, 1.22, 0.24)
cyl(pit, cream, 0, 0.155, 0, 1.29, 0.31)
flatRing(pit, ivory, 0, 0.3, 0, 1.205, 0.094)
for (let i = 0; i < 7; i++)
  ball(
    pit,
    i % 2 ? 0xa36a52 : 0xb77b5e,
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
for (const i of [-1, 0, 1]) {
  const x = i * 1.07
  box(cabinet, 0x705d4f, x, 1.32, -0.33, 1.01, 2.46, 0.05)
  ball(cabinet, 0x705d4f, x, 2.49, -0.33, 0.506, 0.49, 0.024)
  ring(cabinet, gold, x, 2.49, -0.262, 0.508, 0.027, pi)
}
for (const x of [-1.74, -0.53, 0.53, 1.74])
  cyl(cabinet, gold, x, 1.53, 0.48, 0.031, 2.97)
for (const y of [0.11, 3.08]) {
  box(cabinet, navy, 0, y, 0, 3.9, 0.18, 1.27)
  box(cabinet, gold, 0, y + 0.1, 0, 3.82, 0.04, 1.22)
}
const swifts = []
for (let i = 0; i < 6; i++) {
  const b = group(scene)
  const wings = []
  for (const s of [-1, 1]) {
    const wing = group(b)
    const g = geo('feather', () => new T.ConeGeometry(0.123, 0.83, 4))
    const blade = mesh(wing, g, 0x585952, s * 0.39, 0.02, 0, 1, 1, 0.42)
    blade.rotation.z = s * 1.52
    blade.rotation.y = -s * 0.24
    wings.push(wing)
  }
  ball(b, 0x565658, 0, 0, 0, 0.079, 0.068, 0.235)
  swifts.push({ b, wings })
}
const dust = new T.BufferGeometry()
dust.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    Array.from(
      { length: 420 },
      (_, i) => (Math.random() - 0.5) * (i % 3 === 1 ? 15 : 55),
    ),
    3,
  ),
)
const stars = new T.Points(
  dust,
  new T.PointsMaterial({ color: 0xfff0b9, size: 0.035 }),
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
  swifts.forEach(({ b, wings }, i) => {
    const a = t * 0.106 + i * 0.048 + 1.9
    const r = 21 + 1.4 * (i % 3)
    b.position.set(
      r * sin(a),
      6.85 + sin(t * 0.59 + i) * 0.52 + i * 0.24,
      r * cos(a),
    )
    b.rotation.y = a + pi / 2
    b.rotation.z = 0.19 * sin(t * 0.89 + i)
    const flap =
      0.28 +
      0.54 * sin(t * 6.7 + i) * Math.pow(0.5 + 0.5 * sin(t * 0.94 + i), 3)
    wings[0].rotation.z = -flap
    wings[1].rotation.z = flap
  })
  stars.rotation.y = t * 0.019
  stars.position.y = sin(t * 0.6) * 0.46
  landmarks.forEach(({ moving: m, parts }, i) => {
    if (i === 0) {
      m.position.z = -2.44
      m.position.y = 2.5 + 0.22 * sin(0.72 * t)
      m.rotation.z = 0.075 * sin(0.71 * t)
    }
    if (i === 3) m.position.y = 4 + 0.15 * sin(t * 0.52)
    if (i === 4)
      parts.forEach((o, k) =>
        o.rotation.set(
          sin(0.17 * t + k) * 1.2,
          cos(0.15 * t + k),
          t * 0.13 + k,
        ),
      )
    if (i === 5) m.rotation.y = t * 0.24
  })
}
