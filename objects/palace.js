import {
  group,
  part,
  box,
  cyl,
  hoop,
  ball,
  tree,
  arch,
  shine,
  glow,
  tau,
  updates,
  batch,
} from './shapes'
export const lamp = glow('#a15b71', 1)
function pier(x, y, z, w, d, c) {
  const o = part(x, y, z)
  box(o, c, 0, -2.9, 0, w - 0.42, 5.2, d - 0.42)
  for (const [dy, h, s, color] of [
    [-0.65, 0.14, -0.14, 'coral'],
    [-0.45, 0.16, 0, 'pink'],
    [-0.27, 0.34, 0.14, 'cream'],
    [-0.055, 0.11, 0.18, 'ivory'],
  ])
    box(o, color, 0, dy, 0, w + s, h, d + s)
  for (let i = 0; i < 5; i++) {
    const h = 1 + Math.sin(i * 5 + x) * 0.9
    box(
      o,
      i % 2 ? 'lilac' : 'pink',
      (i - 2) * w * 0.16,
      -5.4 - h / 2,
      0,
      w * 0.15,
      h,
      d * 0.6,
    )
  }
  return o
}
const base = pier(-2, 2, 2, 6, 6, 'pink')
for (let i = -2; i <= 2; i++) {
  const x = i * 1.03
  box(base, 'berry', x, -3, 2.8, 0.53, 2.9, 0.05)
  cyl(base, 'berry', x, -1.55, 2.8, 0.266, 0.06).rotation.x = Math.PI / 2
  box(base, lamp, x, -2.7, 2.84, 0.12, 1.7, 0.04)
}
tree(base, -2.4, 0, 2.3, 2.25)
tree(base, -1.73, 0, 2.45, 1.25)
const left = pier(-10, 2, 2, 4, 4, 'lilac')
arch(left, 0, 0, -1.25, 3.55, 4.5, 0.74, 'pink', 0.47)
box(left, 'ivory', 0, 4.5, -1.25, 3.75, 0.22, 1)
hoop(left, shine, 0, 2.56, -1.25, 0.66, 0.038)
ball(left, shine, 0, 2.56, -1.25, 0.16)
tree(left, -1.52, 0, 0.96, 2.4)
export const bridge = part(-6.5, 2, 2)
arch(bridge, 0, -1.88, 0, 3.05, 1.7, 1.33, 'coral')
box(bridge, 'ivory', 0, -0.1, 0, 3.08, 0.2, 1.55)
for (let i = -4; i <= 4; i++)
  box(bridge, 'gold', i * 0.33, 0.006, 0, 0.039, 0.018, 1.52)
const tower = part(-4, 2, -2)
cyl(tower, 'pink', 0, -1, 0, 1.68, 11)
for (let i = 0; i < 16; i++) {
  const q = (i * tau) / 16
  cyl(tower, 'cream', 1.69 * Math.sin(q), 1.3, 1.69 * Math.cos(q), 0.095, 6.3)
}
export const steps = []
for (let i = 0; i < 30; i++) {
  const q = (i * Math.PI) / 20,
    x = 2.45 * Math.sin(q),
    z = 2.45 * Math.cos(q),
    y = (i + 1) / 6
  const o = box(tower, 'cream', x, y - 0.28, z, 1.57, 0.46, 0.53)
  o.rotation.y = q + Math.PI / 2
  box(tower, 'ivory', x, y - 0.04, z, 1.61, 0.08, 0.52).rotation.y =
    o.rotation.y
  steps.push([x - 4, y + 2, z - 2])
}
const crown = part(-4, 7, -2)
for (const [y, r, h, c] of [
  [-0.5, 2, 0.32, 'coral'],
  [-0.29, 2.18, 0.2, 'gold'],
  [-0.12, 2.32, 0.24, 'ivory'],
  [3, 1.95, 0.3, 'cream'],
  [3.24, 2.09, 0.18, 'coral'],
  [3.4, 2.18, 0.14, 'gold'],
])
  cyl(crown, c, 0, y, 0, r, h)
box(crown, 'cream', -2.65, -0.25, 0, 2.2, 0.5, 2.3)
cyl(crown, 'berry', 0, 1.38, 0, 1.13, 2.8)
for (let i = 0; i < 10; i++) {
  const q = (i * tau) / 10,
    x = Math.sin(q),
    z = Math.cos(q)
  arch(crown, x * 1.68, 0, z * 1.68, 1.1, 3, 0.34, 'cream', 0.12).rotation.y = q
  box(crown, lamp, x * 1.12, 1.42, z * 1.12, 0.37, 1.96, 0.05).rotation.y = q
  cyl(crown, 'ivory', x * 1.8, 0.12, z * 1.8, 0.12, 0.24)
}
cyl(crown, 'teal', 0, 4.94, 0, 2.26, 3.02, 0.14, 20)
for (let i = 0; i < 10; i++) {
  const q = (i * tau) / 10
  const rib = group(crown)
  rib.rotation.y = q
  cyl(rib, 'gold', 0, 4.94, 1.2, 0.026, 3.7).rotation.x = -0.612
}
cyl(crown, 'gold', 0, 6.63, 0, 0.1, 0.74)
ball(crown, shine, 0, 7.22, 0, 0.39)
hoop(crown, shine, 0, 7.22, 0, 0.79, 0.025).rotation.y = 0.59
const stairs = part(1, 2, 4)
arch(stairs, 2, -3, 0, 4, 3, 1.65, 'pink')
for (let i = 0; i < 12; i++)
  box(stairs, 'cream', (i + 0.5) / 3, (i + 1) / 12, 0, 0.337, (i + 1) / 6, 1.78)
for (let i = 0; i < 12; i++)
  box(
    stairs,
    'ivory',
    (i + 0.5) / 3,
    (i + 1) / 6 + 0.014,
    0,
    0.336,
    0.036,
    1.84,
  )
const right = pier(7, 4, 4, 4, 4, 'coral')
tree(right, 1.2, 0, 1, 2.1)
tree(right, 0.55, 0, 1.35, 1.3)
export const slider = part(9, 4, 0.5)
box(slider, 'blue', 0, -0.83, 0, 2.24, 1.36, 3)
box(slider, 'ivory', 0, -0.1, 0, 2.4, 0.2, 3)
box(slider, 'gold', 0, -0.43, 0, 2.3, 0.09, 3.04)
const garden = pier(7, 4, -3, 4, 4, 'lilac')
for (let i = 0; i < 3; i++)
  arch(garden, -1.55 + i * 1.55, 0, -1, 1.56, 3.7, 0.58, 'cream', 0.16)
box(garden, 'ivory', 0, 3.76, -1, 4.96, 0.22, 0.85)
tree(garden, 1.52, 0, 0.56, 2.6)
// Project the end onto the same ray from the opening camera.
const tip = [4.9, 4, -3],
  eye = [19.04, 25.74, 25.48]
const [x, y, z] = tip.map((v, i) => v + (v - eye[i]) * 0.19)
const path = part(x, y, z)
box(path, 'pink', -2.5, -0.34, 0, 5, 0.48, 1.7)
box(path, 'ivory', -2.5, -0.06, 0, 5, 0.12, 1.75)
cyl(path, 'blue', -4, -3, 0, 0.55, 6)
arch(path, -4, 0, 0, 2, 3, 0.62, 'lilac')

// Inlaid sundials and pendants tie the suspended foundations together.
for (const p of [right, left, garden]) {
  for (let i = -2; i <= 2; i++) {
    const h = 2.2 + 1.4 * Math.cos(i * 0.88)
    box(p, 'gold', i * 0.57, -0.72 - h / 2, 1.806, 0.035, h, 0.034)
    box(
      p,
      i ? 'cream' : shine,
      i * 0.57,
      -0.72 - h,
      1.82,
      0.19,
      0.19,
      0.058,
    ).rotation.z = 0.785
  }
  for (let i = -1; i <= 1; i++) {
    box(p, 'berry', 1.802, -2.85, i * 0.81, 0.03, 2.9, 0.37)
    box(p, lamp, 1.83, -2.85, i * 0.81, 0.03, 2.22, 0.09)
  }
  cyl(p, 'gold', 0, -5.65, 0, 1.08, 0.23, 1.5, 4)
  ball(p, shine, 0, -7.53, 0, 0.128)
}
for (const [r, t] of [
  [1.27, 0.024],
  [1.1, 0.017],
  [0.52, 0.022],
])
  hoop(base, 'gold', 1.1, 0.021, 0.62, r, t).rotation.x = Math.PI / 2
for (let i = 0; i < 8; i++) {
  const q = (i * tau) / 8
  box(
    base,
    'pink',
    1.1 + Math.sin(q) * 0.87,
    0.018,
    0.62 + Math.cos(q) * 0.87,
    0.1,
    0.024,
    0.1,
  ).rotation.y = q + 0.785
}
for (const [o, x, z] of [
  [left, -1.16, 1.2],
  [base, -1.62, 2.25],
  [right, 1.37, 0.42],
  [garden, 1.6, 1],
]) {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    ball(
      o,
      i % 2 ? 'green' : 'teal',
      x + 0.28 * Math.sin(a),
      0.16,
      z + 0.27 * Math.cos(a),
      0.28 - i * 0.021,
    )
  }
}
for (const p of [base, tower, crown, stairs, garden, left, right]) batch(p)
