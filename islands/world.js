"use strict";
const $ = (s) => document.querySelector(s),
  V = (...a) => new T.Vector3(...a),
  pi = Math.PI,
  tau = pi * 2,
  sin = Math.sin,
  cos = Math.cos,
  clamp = T.MathUtils.clamp,
  lerp = T.MathUtils.lerp;
let seed = 227,
  rand = () => T.MathUtils.seededRandom(seed++),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(27, 1, 0.08, 360),
  renderer;
try {
  renderer = new T.WebGLRenderer({
    canvas: $("#world"),
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
} catch (e) {
  document.body.classList.add("flat");
}
const ivory = 0xfff2da,
  cream = 0xffdfb8,
  coral = 0xeb9488,
  rose = 0xf5b1ad,
  red = 0xb2566a,
  plum = 0x784865,
  gold = 0xf5bc66,
  green = 0x61acaa,
  teal = 0x368b91,
  mint = 0xa9d3b8,
  blue = 0x94b7d1,
  lilac = 0xbea5d9,
  violet = 0x9078b2,
  brown = 0x864956;
const points = [
    [0, 9],
    [-11.1, 4.4],
    [-8, -5.7],
    [1, -10.4],
    [9.65, -5.2],
    [11.56, 6.9],
  ].map(([x, z]) => V(x, 0, z)),
  sizes = [3.35, 3.95, 3.6, 3.8, 3.45, 3.3],
  names = ["初遇码头", "心情花园", "云间咖啡馆", "回忆森林", "星轨天台", "晴屿灯塔"];
const hemi = new T.HemisphereLight(0xfff6fe, 0xf7cedf, 1.7),
  sunlight = new T.DirectionalLight(0xffebcd, 2.05);
sunlight.position.set(8, 14, -5);
scene.add(hemi, sunlight);
scene.fog = new T.Fog(0xffdfcf, 75, 119);
const staticRoot = new T.Group();
scene.add(staticRoot);
const group = (p, x = 0, y = 0, z = 0) => {
    let g = new T.Group();
    p.add(g);
    g.position.set(x, y, z);
    return g;
  },
  materials = new Map(),
  geos = new Map(),
  anims = [],
  glow = new T.MeshBasicMaterial({ color: 0xfff3af }),
  white = new T.MeshBasicMaterial({ color: 0xfffcdf });
function mat(c) {
  if (c.isMaterial) return c;
  if (!materials.has(c)) materials.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.88 }));
  return materials.get(c);
}
function geo(k, make) {
  if (!geos.has(k)) geos.set(k, make());
  return geos.get(k);
}
function mesh(p, g, c, x, y, z, a = 1, b = 1, d = 1) {
  let m = new T.Mesh(g, mat(c));
  p.add(m);
  m.position.set(x, y, z);
  m.scale.set(a, b, d);
  return m;
}
const box = (p, c, x, y, z, a, b, d) =>
    mesh(
      p,
      geo("b", () => new T.BoxGeometry()),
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
      geo("s", () => new T.SphereGeometry(1, 16, 12)),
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
      geo("o", () => new T.OctahedronGeometry()),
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
      geo("c" + [Math.round((rt / r) * 100), n], () => new T.CylinderGeometry(rt / r, 1, 1, n)),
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
      geo("r" + [r, w, arc], () => new T.TorusGeometry(r, w, 6, 56, arc)),
      c,
      x,
      y,
      z,
    ),
  flatRing = (...a) => {
    let o = ring(...a);
    o.rotation.x = pi / 2;
    return o;
  },
  line = (p, c, a, b, w = 0.024) => {
    let m = cyl(p, c, ...a.clone().lerp(b, 0.5).toArray(), w, a.distanceTo(b), w, 7);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    return m;
  };
const shade = new T.MeshBasicMaterial({
  color: 0x833559,
  transparent: true,
  opacity: 0.12,
  depthWrite: false,
});
function shadow(p, x, z, r, d = r, y = 0.02) {
  ball(p, shade, x, y, z, r, 0.009, d);
}
function arch(p, c, x, y, z, r, h, w = 0.23, depth = 0.35) {
  let g = group(p, x, y, z);
  for (let sign of [-1, 1]) box(g, c, sign * (r + w / 2), h / 2, 0, w, h, depth);
  let s = new T.Shape();
  s.absarc(0, 0, r + w, 0, pi, false);
  s.absarc(0, 0, r, pi, 0, true);
  s.closePath();
  mesh(
    g,
    geo(
      "a" + [r, w, depth],
      () => new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 18 }),
    ),
    c,
    0,
    h,
    -depth / 2,
  );
  return g;
}
function hanging(p, x, y, z, s = 1) {
  cyl(p, gold, x, y - s / 2, z, 0.014, s);
  gem(p, glow, x, y - s, z, 0.078, 0.15, 0.078);
}
function isle(i) {
  let a = points[i],
    r = sizes[i],
    p = group(staticRoot, a.x, 0, a.z),
    c = [coral, rose, blue, green, lilac, coral][i],
    dark = [red, red, teal, teal, violet, red][i],
    n = 24;
  cyl(p, c, 0, -2.24, 0, r * 0.82, 3.94, r * 0.95, n);
  cyl(p, dark, 0, -4.36, 0, r * 0.8, 0.32, r * 0.84, n);
  cyl(p, c, 0, -5, 0, r * 0.41, 1, r * 0.79, 8);
  cyl(p, dark, 0, -6.26, 0, 0.045, 1.6, r * 0.48, 8);
  for (let [y, t, b, k] of [
    [-0.55, 0.13, 0.99, cream],
    [-0.39, 0.19, 1.02, c],
    [-0.265, 0.07, 1.015, gold],
    [-0.12, 0.24, 1.04, ivory],
  ])
    cyl(p, k, 0, y, 0, r * b, t, r * b, 48);
  flatRing(p, gold, 0, 0.013, 0, r - 0.19, 0.022);
  flatRing(p, cream, 0, 0.012, 0, r - 0.32, 0.03);
  for (let j = 0; j < 16; j++) {
    let q = group(p);
    q.rotation.y = (j * pi) / 8;
    let wall = group(q, 0, -3.99, r * 0.827);
    wall.rotation.x = 0.116;
    box(wall, dark, 0, 1.12, 0, 0.51, 2.24, 0.09);
    cyl(wall, dark, 0, 2.24, 0, 0.255, 0.09).rotation.x = pi / 2;
    arch(wall, c, 0, 0, 0.05, 0.25, 2.24, 0.075, 0.13);
    if (j % 2 == 0) hanging(q, 0.4, -0.53, r * 1.02, 1.5 + rand() * 3.9);
  }
  shadow(p, 0, -1.2, 1.95, 1.3);
  return p;
}
let bases = points.map((a, i) => isle(i));
function pine(p, x, z, s, c = teal) {
  let g = group(p, x, 0, z);
  g.scale.setScalar(s);
  shadow(g, 0.02, 0.18, 0.49, 0.55);
  cyl(g, brown, 0, 0.37, 0, 0.099, 0.7);
  cyl(g, c, 0, 0.99, 0, 0.51, 1.3, 0.19, 9);
  cyl(g, c === teal ? green : mint, 0, 1.63, 0, 0.37, 1, 0.1, 9);
  cyl(g, gold, 0, 2.11, 0, 0.181, 0.57, 0, 9);
}
function blossom(p, x, z, s, c = rose) {
  let g = group(p, x, 0, z);
  g.scale.setScalar(s);
  shadow(g, 0, 0.18, 0.85, 0.73);
  cyl(g, brown, 0, 0.85, 0, 0.118, 1.7, 0.07);
  for (let j = 0; j < 8; j++) {
    let a = j * 2.4,
      h = 1.68 + rand() * 0.82,
      r = 0.45 + rand() * 0.4;
    let b = V(cos(a) * r, h, sin(a) * r);
    line(g, brown, V(0, 0.75, 0), b, 0.05);
    ball(g, [c, c, 0xffc5ba, coral][j % 4], ...b.toArray(), 0.68, 0.68, 0.67);
  }
  ball(g, c, 0, 2.5, 0, 0.88, 0.8, 0.88);
  for (let i = -1; i <= 1; i++) hanging(g, i * 0.78, 1.94, 0.58, 0.48 + rand() * 0.63);
}
function lamp(p, x, z, s = 1) {
  let g = group(p, x, 0, z);
  g.scale.setScalar(s);
  shadow(g, 0, 0.08, 0.21);
  cyl(g, teal, 0, 0.5, 0, 0.055, 1);
  cyl(g, gold, 0, 0.1, 0, 0.15, 0.2, 0.1);
  ball(g, glow, 0, 1.14, 0, 0.174, 0.205, 0.174);
  cyl(g, gold, 0, 1.35, 0, 0.22, 0.19, 0, 8);
}
function flowers(p, x, z, c, n = 14) {
  for (let i = 0; i < n; i++) {
    let a = i * 2.4,
      r = rand() * 0.76,
      b = x + r * cos(a),
      d = z + r * sin(a),
      s = 0.07 + rand() * 0.12;
    ball(p, i % 3 ? mint : green, b, s * 0.52, d, s, s * 0.86, s);
    ball(p, i % 3 ? c : ivory, b, s * 1.38, d, s * 0.49);
  }
}
function bridge(i) {
  let a = points[i],
    b = points[i + 1],
    u = b.clone().sub(a).normalize(),
    start = a.clone().addScaledVector(u, sizes[i] - 0.2),
    end = b.clone().addScaledVector(u, 0.2 - sizes[i + 1]),
    len = start.distanceTo(end),
    g = group(staticRoot, ...start.toArray());
  g.rotation.y = Math.atan2(u.x, u.z);
  box(g, cream, 0, -0.21, len / 2, 1.84, 0.31, len);
  for (let j = 0; j < Math.ceil(len / 0.44); j++) {
    let step = len / Math.ceil(len / 0.44);
    box(g, ivory, 0, -0.05, (j + 0.5) * step, 1.93, 0.12, step - 0.014);
  }
  for (let k of [-1, 1]) {
    box(g, gold, k * 0.926, -0.2, len / 2, 0.05, 0.065, len);
    let span = arch(
      g,
      [rose, lilac, green, blue, coral][i],
      k * 0.66,
      -3.22,
      len / 2,
      Math.min(2.14, len / 2 - 0.16),
      2.79 - Math.min(2.14, len / 2 - 0.16),
      0.32,
      0.41,
    );
    span.rotation.y = pi / 2;
    for (let j = 0; j <= 4; j++) {
      let z = (j * len) / 4;
      box(g, j % 2 ? cream : rose, k * 0.88, 0.27, z, 0.16, 0.55, 0.16);
      ball(g, j % 2 ? gold : glow, k * 0.88, 0.59, z, 0.101);
    }
    box(g, gold, k * 0.88, 0.39, len / 2, 0.046, 0.05, len);
  }
}
for (let i = 0; i < 5; i++) bridge(i);
function portal(p, c, r, h) {
  arch(p, c, 0, 0, 0, r, h, 0.38, 0.52);
  ring(p, gold, 0, h, 0.275, r + 0.11, 0.035, pi);
  for (let k of [-1, 1]) {
    box(p, gold, k * (r + 0.11), h / 2, 0.27, 0.052, h, 0.03);
    for (let y of [0.16, h]) box(p, ivory, k * (r + 0.19), y, 0, 0.56, 0.19, 0.68);
  }
  for (let y of [h + r + 0.35, h + r + 0.57]) box(p, ivory, 0, y, 0, r * 2 + 1, 0.18, 0.84);
  box(p, gold, 0, h + r + 0.45, 0, r * 2 + 0.9, 0.07, 0.8);
}
{
  let g = bases[0],
    p = group(g, 0, 0, -1.35);
  portal(p, coral, 1.26, 2.37);
  ring(p, gold, 0, 2.69, 0, 0.64, 0.047);
  gem(p, glow, 0, 2.69, 0, 0.31, 0.53, 0.31);
  hanging(p, 0, 3.8, 0, 0.48);
  pine(g, -1.31, -2.18, 1);
  pine(g, 2.26, -0.6, 0.8);
  pine(g, 2.04, -1.65, 1.15);
  flowers(g, 1.7, -0.3, coral);
  flowers(g, -1.94, -1.76, rose);
  for (let k of [-1, 1]) lamp(g, k * 1.75, 1.66);
  for (let r of [0.84, 1.11, 1.23]) flatRing(g, gold, 0, 0.018, 0.47, r, 0.018);
}
let buds = [];
{
  let p = bases[1];
  blossom(p, -1.38, -1, 1.52);
  blossom(p, 1.25, -1.86, 1.08, 0xffc0bd);
  for (let j = 0; j < 9; j++) {
    let a = j * 0.269 - 1.076,
      x = sin(a) * 2.86,
      z = cos(a) * 2.86;
    flowers(p, x, z, coral, 12);
    let g = group(scene, x + points[1].x, 0, z + points[1].z);
    cyl(g, teal, 0, 0.37, 0, 0.04, 0.74);
    let head = group(g, 0, 0.79, 0);
    buds.push(head);
    for (let k = 0; k < 5; k++)
      ball(head, k % 2 ? rose : ivory, 0.2 * sin((k * tau) / 5), 0.2 * cos((k * tau) / 5), 0, 0.16);
    ball(head, gold, 0, 0, 0.075, 0.14);
  }
  for (let k of [-1, 1]) lamp(p, k * 2.85, -0.55, 1.3);
}
function tower(p, x, z, c, h, r, cafe = false) {
  let g = group(p, x, 0, z);
  shadow(g, 0, 0.4, r * 1.38);
  cyl(g, c, 0, h / 2, 0, r, h, r);
  for (let y of [0.16, h - 0.36, h - 0.12]) cyl(g, ivory, 0, y, 0, r + 0.12, 0.2);
  for (let j = 0; j < 10; j++) {
    let k = group(g);
    k.rotation.y = (j * tau) / 10;
    let height = h - 1.46;
    box(k, cafe ? teal : red, 0, 0.58 + height / 2, r, 0.54, height, 0.069);
    cyl(k, cafe ? teal : red, 0, 0.58 + height, r, 0.27, 0.07).rotation.x = pi / 2;
    arch(k, cream, 0, 0.58, r + 0.042, 0.27, height, 0.055, 0.086);
    box(k, gold, 0, 0.58 + height / 2, r + 0.067, 0.03, height, 0.04);
    if (!cafe) box(k, ivory, r * 0.31, h / 2, r * 0.97, 0.115, h - 0.2, 0.13);
  }
  if (cafe) {
    ball(g, green, 0, h, 0, r * 1.04, 1.5, r * 1.04);
    for (let j = 0; j < 24; j++) {
      let a = group(g);
      a.rotation.y = (j * pi) / 12;
      box(a, j % 2 ? ivory : coral, 0, h - 0.47, r + 0.22, 0.51, 0.12, 0.89).rotation.x = 0.44;
      ball(a, j % 2 ? ivory : coral, 0, h - 0.68, r + 0.61, 0.255, 0.21, 0.115);
    }
    box(g, teal, 0, 0.96, r + 0.14, 1, 1.92, 0.15);
    arch(g, gold, 0, 0, r + 0.21, 0.48, 1.52, 0.1, 0.09);
    ball(g, gold, 0.32, 0.89, r + 0.24, 0.058);
  } else {
    cyl(g, cream, 0, h, 0, r + 0.35, 0.25);
    cyl(g, red, 0, h + 1, 0, 0.68, 2);
    for (let j = 0; j < 10; j++) {
      let k = group(g);
      k.rotation.y = (j * tau) / 10;
      arch(k, ivory, 0, h + 0.04, r * 0.94, 0.31, 1.38, 0.136, 0.24);
      box(k, glow, 0, h + 1, 0.696, 0.3, 1.39, 0.06);
    }
    cyl(g, cream, 0, h + 2.04, 0, r + 0.29, 0.22);
    cyl(g, teal, 0, h + 3.32, 0, r + 0.39, 2.5, 0.03, 20);
    for (let j = 0; j < 10; j++)
      line(
        g,
        gold,
        V((r + 0.39) * sin((j * pi) / 5), h + 2.1, (r + 0.39) * cos((j * pi) / 5)),
        V(0, h + 4.62, 0),
        0.023,
      );
  }
  let y = h + (cafe ? 1.68 : 4.85);
  ball(g, glow, 0, y, 0, 0.24);
  ring(g, gold, 0, y, 0, 0.48);
  return g;
}
{
  let g = bases[2];
  tower(g, -0.4, -0.98, rose, 2.85, 1.35, true);
  pine(g, -2.46, -0.38, 1.28);
  pine(g, 1.11, -2.36, 1);
  for (let k of [-1, 1]) {
    let x = k * 1.87;
    lamp(g, k * 2.67, 1);
    cyl(g, brown, x, 0.41, 1.7, 0.072, 0.82);
    cyl(g, cream, x, 0.84, 1.7, 0.49, 0.09);
    cyl(g, ivory, x, 0.98, 1.7, 0.12, 0.19, 0.15);
    ring(g, ivory, x + 0.14, 1, 1.7, 0.075, 0.024);
    for (let j of [-1, 1]) cyl(g, coral, x + j * 0.58, 0.255, 1.96, 0.26, 0.51, 0.21);
  }
}
{
  let g = bases[3];
  for (let j = 0; j < 12; j++) {
    let a = j * 0.32 - 1.69;
    pine(g, Math.sin(a) * 2.86, -Math.cos(a) * 2.94, 0.74 + rand() * 1.34, j % 3 ? teal : green);
  }
  blossom(g, -1.86, 0.21, 0.93, lilac);
  flowers(g, 2.31, 0.38, rose, 26);
  let p = group(g, 0, 0, -0.94);
  portal(p, lilac, 0.9, 1.72);
  ring(p, glow, 0, 1.9, 0, 0.46, 0.076, 0.82 * tau).rotation.z = 0.6;
  for (let k of [-1, 1]) lamp(g, k * 1.7, 1.66);
}
let astro = group(scene, points[4].x, 2.65, points[4].z - 0.86);
{
  let g = bases[4];
  cyl(g, violet, 0, 0.48, -0.86, 0.84, 0.96, 0.55);
  cyl(g, gold, 0, 0.99, -0.86, 0.76, 0.12);
  for (let i = 0; i < 4; i++) {
    let j = ring(astro, i % 2 ? gold : ivory, 0, 0, 0, 1.47 + i * 0.146, 0.055);
    j.rotation.set(i * 0.71, i * 0.37, i * 0.31);
    ball(j, glow, 1.47 + i * 0.146, 0, 0, 0.116);
  }
  ball(astro, glow, 0, 0, 0, 0.66);
  for (let k of [-1, 1]) {
    pine(g, k * 2.28, 0.16, 1.07);
    flowers(g, k * 2.34, 0.44, lilac);
    lamp(g, k * 1.77, 1.75);
  }
}
tower(bases[5], 1.04, -0.68, coral, 3.65, 1.29);
pine(bases[5], -1.92, -1, 1.03);
pine(bases[5], -2.19, -0.29, 0.69);
flowers(bases[5], -1.66, 0.08, rose);
lamp(bases[5], 1.93, 1.21);

// Distant floating sanctuaries and clouds
let mist = new T.MeshBasicMaterial({
  color: 0xfff8eb,
  opacity: 0.28,
  transparent: true,
  depthWrite: false,
});
for (let i = 0; i < 26; i++) {
  let a = i * 2.4 + 0.2,
    d = 27 + rand() * 34,
    g = group(staticRoot, sin(a) * d, -5 + rand() * 11, cos(a) * d),
    r = 0.63 + rand() * 1.12;
  if (g.position.x < -14 && g.position.z < -9) g.position.y -= 8;
  cyl(g, i % 2 ? lilac : blue, 0, -1.5, 0, 0.03, 3, r, 5);
  cyl(g, cream, 0, 0.04, 0, r + 0.12, 0.14, r + 0.12, 6);
  if (i % 3 == 0) arch(g, lilac, 0, 0.1, 0, 0.46, 1.4, 0.27, 0.37);
  else if (i % 3 == 1) {
    cyl(g, rose, 0, 1, 0, 0.65, 2);
    cyl(g, violet, 0, 2.66, 0, 0.81, 1.43, 0.015, 6);
  } else pine(g, 0, 0, 1.18);
  for (let j = 0; j < 5; j++) gem(g, rose, rand() * 4 - 2, -3 - rand() * 3, rand() * 3, 0.17, 0.29, 0.17);
}
for (let j = 0; j < 53; j++) {
  let a = j * 2.39,
    d = 33 + rand() * 61,
    g = group(staticRoot, sin(a) * d, rand() * 17 - 9, cos(a) * d);
  for (let k = -3; k <= 3; k++)
    ball(g, mist, k * 1.35, rand() * 0.36, rand() * 0.68, 1.5 + rand() * 1.6, 0.42 + rand() * 0.74, 1.36);
}
let starfield = new T.BufferGeometry(),
  dust = [];
for (let i = 0; i < 680; i++) dust.push(rand() * 62 - 31, rand() * 23 - 9, rand() * 58 - 29);
starfield.setAttribute("position", new T.Float32BufferAttribute(dust, 3));
let motes = new T.Points(
  starfield,
  new T.PointsMaterial({ color: 0xfff6c0, size: 0.092, transparent: true, opacity: 0.88 }),
);
scene.add(motes);
const daySky = new T.ShaderMaterial({
  depthWrite: false,
  depthTest: false,
  uniforms: { night: { value: 0 }, aspect: { value: 1 }, tm: { value: 0 } },
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader: `varying vec2 v;uniform float night,aspect,tm;
void main(){
 float t=v.y;
 vec3 col=mix(vec3(1.,.839,.742),vec3(.814,.736,.902),smoothstep(.48,1.13,t));col=mix(vec3(.915,.690,.744),col,smoothstep(-.05,.51,t));
 vec3 dark=mix(vec3(.53,.416,.65),vec3(.082,.121,.31),t);
 vec2 q=(v-vec2(.799,.783))*vec2(aspect,1.);float r=length(q);
 col=mix(col,dark,night);
 col+=mix(vec3(.17,.155,.035),vec3(.205,.241,.315),night)*exp(-r*6.);
 float sun=1.-smoothstep(.061,.063,r);
 col=mix(col,mix(vec3(1.,.997,.88),vec3(.94,.985,1.),night),sun);
 col+=.14*exp(-abs(r-.077)*700.);
 vec2 b=mat2(.8,-.6,.6,.8)*q; b.y*=2.1;
 col+=.18*exp(-abs(length(b)-.217)*460.)+.14*exp(-abs(length(b)-.229)*520.);
 float wave=sin(285.*t+3.*sin(v.x*38.+t*32.+tm*.4)+sin(v.x*129.+tm))*sin(t*770.+sin(v.x*43.));
 col+=vec3(.045,.04,.04)*wave*(1.-smoothstep(.01,.39,t));
 col+=(1.-smoothstep(.008,.096,abs(q.x+wave*.04)))*smoothstep(.4,.9,wave)*.22*(1.-smoothstep(.24,.54,t));
 gl_FragColor=vec4(col,1.);
}`,
});
let sky = new T.Mesh(new T.PlaneGeometry(2, 2), daySky);
sky.frustumCulled = false;
sky.renderOrder = -999;
scene.add(sky);
// Batch repeated architectural detail into instanced draws.
staticRoot.updateMatrixWorld(true);
let batches = new Map(),
  occluders = new Map(),
  hiddenMatrix = new T.Matrix4().makeScale(0, 0, 0);
function bindProp(obj, batch, i) {
  let root = obj;
  while (root.parent && root.parent !== staticRoot && !bases.includes(root.parent)) root = root.parent;
  if (!bases.includes(root.parent) || obj.matrixWorld.elements[13] < 0.049) return;
  if (!occluders.has(root)) {
    let bounds = new T.Box3().setFromObject(root),
      pos = bounds.getCenter(V()),
      size = bounds.getSize(V());
    occluders.set(root, { pos, size, visible: true, parts: [] });
  }
  occluders.get(root).parts.push([batch, i, obj.matrixWorld]);
}
function behind(pos, r) {
  if (wide || (!walk && Math.abs(dragYaw) < 0.36)) return false;
  let dir = cam.position.clone().sub(hero.position);
  dir.y = 0;
  let end = dir.length();
  dir.normalize();
  let dif = pos.clone().sub(hero.position),
    depth = dif.dot(dir);
  return depth > 0.06 && depth < end + r && Math.abs(dif.x * dir.z - dif.z * dir.x) < r + 0.38;
}
function clearView() {
  for (let obj of occluders.values()) {
    let { pos, size } = obj,
      vis = !behind(pos, Math.max(size.x, size.z) * 0.51);
    if (vis !== obj.visible) {
      obj.visible = vis;
      for (let [batch, i, m] of obj.parts) {
        batch.setMatrixAt(i, vis ? m : hiddenMatrix);
        batch.instanceMatrix.needsUpdate = true;
      }
    }
  }
  astro.visible = !behind(astro.position, 2.18);
  for (let g of glints) g.visible = !behind(g.position, g.scale.x * 0.55);
  for (let head of buds) head.parent.visible = !behind(head.parent.position, 0.3);
}
staticRoot.traverse((m) => {
  if (!m.isMesh) return;
  let transparent = m.material.transparent,
    k = m.geometry.uuid + (transparent ? m.material.uuid : m.material.isMeshBasicMaterial ? "lit" : "std");
  if (!batches.has(k)) batches.set(k, []);
  batches.get(k).push(m);
});
for (let list of batches.values()) {
  let sample = list[0],
    mat = sample.material.transparent
      ? sample.material.clone()
      : sample.material.isMeshBasicMaterial
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial({ roughness: 0.9 });

  let set = new T.InstancedMesh(sample.geometry, mat, list.length);
  list.forEach((m, i) => {
    set.setMatrixAt(i, m.matrixWorld);
    bindProp(m, set, i);
    if (!mat.transparent) set.setColorAt(i, m.material.color);
  });
  scene.add(set);
}
scene.remove(staticRoot);
batches.clear();
function bird(i) {
  let body = group(scene);
  ball(body, ivory, 0, 0, 0, 0.23, 0.13, 0.13);
  ball(body, ivory, 0.16, 0.075, 0, 0.112);
  gem(body, gold, 0.285, 0.06, 0, 0.1, 0.04, 0.043);
  let wings = [-1, 1].map((k) => {
    let g = group(body);
    ball(g, ivory, -0.04, 0.02, k * 0.24, 0.127, 0.038, 0.313);
    return g;
  });
  anims.push((t) => {
    let a = t * 0.127 + i * 0.21;
    body.position.set(16 * cos(a), 4.67 + sin(t + i) * 0.48 + i * 0.36, 12 * sin(a));
    body.rotation.y = -a - pi / 2;
    wings[0].rotation.x = sin(5 * t + i) * 0.66;
    wings[1].rotation.x = -wings[0].rotation.x;
  });
}
for (let i = 0; i < 4; i++) bird(i);
// Xiaoqing, in a hood and travelling cape
const hero = group(scene),
  body = group(hero),
  feet = [],
  arms = [];
let shadowFoot = group(hero);
shadow(shadowFoot, 0, 0.03, 0.43, 0.31);
for (let k of [-1, 1]) {
  feet.push(ball(hero, brown, k * 0.151, 0.138, 0.01, 0.126, 0.135, 0.17));
  arms.push(ball(body, cream, k * 0.332, 0.57, 0, 0.108, 0.197, 0.12));
  ball(body, ivory, k * 0.302, 1.337, 0, 0.144, 0.155, 0.12);
  ball(body, rose, k * 0.312, 1.35, 0.061, 0.089, 0.089, 0.081);
}
cyl(body, coral, 0, 0.52, 0, 0.393, 0.664, 0.21, 24);
cyl(body, cream, 0, 0.215, 0, 0.398, 0.067, 0.389);
ball(body, 0xb94f5c, 0, 0.815, 0, 0.379, 0.122, 0.353);
ball(body, ivory, 0, 1.107, 0, 0.466, 0.411, 0.428);
ball(body, 0xc98c63, 0, 1.07, 0.21, 0.39, 0.306, 0.292);
for (let k of [-1, 1]) {
  ball(body, 0x472d45, k * 0.158, 1.11, 0.475, 0.036, 0.047, 0.03);
  ball(body, rose, k * 0.243, 1.038, 0.425, 0.052, 0.029, 0.03);
  ball(body, ivory, k * 0.055, 1.021, 0.486, 0.09, 0.074, 0.055);
}
ball(body, 0x583047, 0, 1.057, 0.538, 0.048, 0.03, 0.033);
ball(body, gold, 0, 0.764, 0.349, 0.065);
let scarf = group(body, 0, 0.78, -0.34);
box(scarf, red, -0.16, -0.145, -0.105, 0.133, 0.4, 0.079).rotation.x = 0.49;
ball(body, teal, 0, 0.54, -0.295, 0.235, 0.244, 0.132);
box(body, green, 0, 0.61, -0.4, 0.366, 0.133, 0.06);
gem(body, gold, 0, 0.56, -0.44, 0.053, 0.067, 0.018);
ball(body, brown, 0, 0.29, -0.396, 0.134, 0.127, 0.231);
let halo = flatRing(body, gold, 0, 1.652, 0, 0.253, 0.021);
gem(body, glow, 0, 1.66, 0, 0.047, 0.111, 0.047);
hero.position.copy(points[0]);
hero.position.z += 0.52;
let night = 0,
  lighting = 0,
  weather = "clear";
const gleam = document.createElement("canvas");
gleam.width = gleam.height = 96;
const brush = gleam.getContext("2d"),
  rad = brush.createRadialGradient(48, 48, 1, 48, 48, 48);
rad.addColorStop(0, "rgba(255,248,180,1)");
rad.addColorStop(0.25, "rgba(255,217,142,.47)");
rad.addColorStop(1, "rgba(255,176,102,0)");
brush.fillStyle = rad;
brush.fillRect(0, 0, 96, 96);
let glowMap = new T.CanvasTexture(gleam),
  glowMaterial = new T.SpriteMaterial({
    map: glowMap,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 0.6,
  });
const glints = [];
function bloom(x, y, z, r) {
  let s = new T.Sprite(glowMaterial);
  s.position.set(x, y, z);
  s.scale.set(r, r, 1);
  scene.add(s);
  glints.push(s);
}
bloom(12.6, 8.5, 6.22, 3);
bloom(12.6, 4.6, 6.22, 4.8);
bloom(9.65, 2.65, -6.06, 4.1);
bloom(0, 2.69, 7.65, 2.7);
bloom(1, 1.91, -11.34, 2.47);
let drops = new T.BufferGeometry(),
  rainVerts = [];
for (let j = 0; j < 1250; j++) {
  let x = rand() * 44 - 22,
    y = rand() * 28 - 9,
    z = rand() * 44 - 22;
  rainVerts.push(x, y, z, x - 0.042, y - 0.29, z);
}
drops.setAttribute("position", new T.Float32BufferAttribute(rainVerts, 3));
let drizzle = new T.LineSegments(
  drops,
  new T.LineBasicMaterial({ color: 0xe4eeff, transparent: true, opacity: 0.47, depthWrite: false }),
);
scene.add(drizzle);

let orbit = { yaw: 0, pitch: 0.565, zoom: 1, x: 0, z: 0 },
  wide = true,
  stage = 0,
  walk = null,
  preview = -1,
  manual = false,
  held = false,
  keys = new Set(),
  dragYaw = 0,
  followPitch = 0.26,
  followDist = 8.3,
  reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let pointers = new Map(),
  lastTap = null,
  camGoal = V(),
  aim = V(),
  focus = V(),
  baseDist = 65;
function resize() {
  let w = innerWidth,
    h = innerHeight;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  renderer?.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(2500000 / w / h)));
  renderer?.setSize(w, h, false);
  daySky.uniforms.aspect.value = w / h;
  baseDist = Math.max(57, 70 / cam.aspect) + 5;
}
resize();
addEventListener("resize", resize);
function home() {
  orbit = { yaw: 0, pitch: 0.565, zoom: 1, x: 0, z: 0 };
  preview = -1;
  dragYaw = 0;
  followDist = 8.3;
  followPitch = 0.26;
}
function zoom(f) {
  if (wide) orbit.zoom = clamp(orbit.zoom * f, 0.26, 1.8);
  else followDist = clamp(followDist * f, 6, 12);
}
function pan(dx, dy) {
  let s = (baseDist * orbit.zoom * 0.48) / innerHeight,
    y = orbit.yaw;
  orbit.x = clamp(orbit.x - s * (dx * cos(y) + dy * sin(y)), -28, 28);
  orbit.z = clamp(orbit.z - s * (dy * cos(y) - dx * sin(y)), -28, 28);
}
const canvas = $("#world");
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onwheel = (e) => {
  e.preventDefault();
  zoom(Math.exp(e.deltaY * 0.0011));
};
canvas.onpointerdown = (e) => {
  pointers.set(e.pointerId, e);
  canvas.setPointerCapture(e.pointerId);
  lastTap = pointers.size === 1 ? e : null;
};
canvas.onpointermove = (e) => {
  let a = pointers.get(e.pointerId);
  if (!a) return;
  let dx = e.clientX - a.clientX,
    dy = e.clientY - a.clientY;
  if (lastTap && Math.hypot(e.clientX - lastTap.clientX, e.clientY - lastTap.clientY) > 5) lastTap = null;
  if (pointers.size > 1) {
    let b = [...pointers.values()].find((v) => v !== a),
      dist = (v) => Math.hypot(v.clientX - b.clientX, v.clientY - b.clientY);
    zoom((dist(a) + 1) / (dist(e) + 1));
    if (wide) pan(dx * 0.5, dy * 0.5);
  } else if (wide) {
    if (e.buttons !== 1 || e.shiftKey || keys.has("Space") || $("#pan").classList.contains("on"))
      pan(dx, dy);
    else {
      orbit.yaw -= dx * 0.006;
      orbit.pitch = clamp(orbit.pitch + dy * 0.005, 0.09, 1.47);
    }
  } else {
    dragYaw -= dx * 0.006;
    followPitch = clamp(followPitch + dy * 0.005, -0.03, 1.13);
  }
  pointers.set(e.pointerId, e);
};
canvas.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  if (lastTap && wide) {
    let ray = new T.Raycaster();
    ray.setFromCamera({ x: (2 * e.clientX) / innerWidth - 1, y: 1 - (2 * e.clientY) / innerHeight }, cam);
    let target = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), 0), V());
    if (target) {
      let i = points.findIndex((p, i) => target.distanceTo(p) < sizes[i] + 0.3);
      if (i >= 0) inspect(i);
    }
  }
  lastTap = null;
};
canvas.onpointercancel = (e) => {
  pointers.delete(e.pointerId);
  lastTap = null;
};
onkeydown = (e) => {
  if (e.target.matches("textarea,input,select") || document.querySelector("dialog[open]")) return;
  keys.add(e.code);
};
onkeyup = (e) => keys.delete(e.code);
onblur = () => {
  keys.clear();
  held = false;
  pointers.clear();
};
function travel(to) {
  let a = hero.position.clone(),
    b = points[to].clone();
  b.z += to == 1 ? 0.87 : 1.08;
  let path = [a, points[stage].clone(), points[to].clone(), b];
  // Stay on the bridge axis, easing into each landing.
  if (to === stage + 1) {
    let dir = points[to].clone().sub(points[stage]).normalize();
    path = [
      a,
      points[stage].clone().addScaledVector(dir, 2.8),
      points[to].clone().addScaledVector(dir, -2.7),
      b,
    ];
  }
  if (to === 3)
    path.splice(1, 0, points[2].clone().add(V(1.35, 0, 0.51)), points[2].clone().add(V(1.84, 0, -0.77)));
  if (to === 5) path.splice(path.length - 1, 0, points[5].clone().add(V(-0.92, 0, -0.5)));
  let curve = new T.CatmullRomCurve3(path, false, "catmullrom", 0.12);
  walk = { to, t: 0, wait: reduce ? 0 : 1.18, curve, len: curve.getLength() };
  dragYaw = 0;
  followPitch = 0.307;
  held = false;
  keys.clear();
  showRoad();
  if (reduce) finishWalk();
}
function finishWalk() {
  if (!walk) return;
  stage = walk.to;
  hero.position.copy(walk.curve.getPointAt(1));
  walk = null;
  held = false;
  dragYaw = 0;
  followPitch = 0.18;
  arrive();
}
function spherical(d, yaw, pitch) {
  return V(d * sin(yaw) * cos(pitch), d * sin(pitch), d * cos(yaw) * cos(pitch));
}
let followYaw = 0,
  initial = true,
  prev = 0,
  tm = 0;
function frame(ms) {
  let dt = Math.min(0.135, (ms - prev) / 1000 || 0.01);
  prev = ms;
  tm += dt;
  let t = tm,
    run = false;
  if (wide) {
    let d = baseDist * orbit.zoom;
    aim.set(orbit.x, preview >= 0 ? 1.28 : innerHeight < 710 && cam.aspect > 1 ? -1.3 : -0.49, orbit.z);
    camGoal.copy(aim).add(spherical(d, orbit.yaw, orbit.pitch));
    if (keys.has("ArrowLeft")) orbit.yaw += dt;
    if (keys.has("ArrowRight")) orbit.yaw -= dt;
    if (keys.has("ArrowUp")) zoom(1 - dt);
    if (keys.has("ArrowDown")) zoom(1 + dt);
  } else {
    if (walk) {
      let w = walk;
      let moving = !manual || held || keys.has("KeyW") || keys.has("ArrowUp");
      if (!document.querySelector("dialog[open]")) {
        w.wait -= dt;
        if (w.wait <= 0 && moving) {
          run = true;
          w.t = clamp(w.t + (dt * 2.42) / w.len, 0, 1);
        }
      }
      hero.position.copy(w.curve.getPointAt(w.t));
      let dir = w.curve.getTangentAt(w.t);
      let yaw = Math.atan2(dir.x, dir.z);
      hero.rotation.y +=
        Math.atan2(sin(yaw - hero.rotation.y), cos(yaw - hero.rotation.y)) * (1 - Math.exp(-dt * 12));
      let main = w.curve
        .getPointAt(Math.min(1, w.t + 0.34))
        .sub(w.curve.getPointAt(Math.max(0, w.t - 0.19)));
      followYaw = Math.atan2(-main.x, -main.z);
      $("#meter").style.width = w.t * 100 + "%";
      if (w.t >= 1) finishWalk();
    }
    if (!walk) {
      followYaw = 0.18;
      hero.rotation.y +=
        Math.atan2(sin(0.14 - hero.rotation.y), cos(0.14 - hero.rotation.y)) * (1 - Math.exp(-dt * 5));
    }
    let mobile = (cam.aspect < 0.94 || innerWidth <= 650) && innerHeight > 595,
      d = walk ? followDist : (mobile ? 2.02 : stage === 5 ? 1.5 : 1.1) * followDist;
    let yaw = followYaw + dragYaw;
    aim.copy(hero.position);
    aim.y = walk ? 0.98 : mobile ? -0.64 : 1.48;
    if (!walk && !mobile && !$("#panel").hidden)
      aim.addScaledVector(V(cos(yaw), 0, -sin(yaw)), d * 0.24 * cam.aspect * 0.41);
    if (!walk && mobile) aim.y = $("#panel").hidden ? 1.28 : 0.86 - d * 0.129;
    camGoal.copy(aim).add(spherical(d, yaw, followPitch));
  }
  let k = initial || reduce ? 1 : 1 - Math.exp(-dt * (wide ? 7 : 5.3));
  initial = false;
  cam.position.lerp(camGoal, k);
  focus.lerp(aim, k);
  cam.lookAt(focus);
  cam.updateMatrixWorld();
  let f = run ? sin(t * 12) : 0;
  feet.forEach((m, i) => {
    m.position.z = f * (i ? -0.17 : 0.17);
    m.position.y = 0.137 + Math.max(0, f * (i ? 1 : -1)) * 0.13;
    arms[i].rotation.x = f * (i ? -1 : 1) * 0.66;
  });
  body.position.y = run ? Math.abs(f) * 0.077 : sin(t * 2) * 0.022;
  body.rotation.z = f * 0.047;
  halo.position.y = 1.654 + sin(t * 2.2) * 0.044;
  scarf.rotation.x = 0.22 + sin(t * 6) * 0.13;
  buds.forEach((o, i) =>
    o.scale.setScalar(lerp(o.scale.x, answers[i] != null ? 1.24 : 0.52, Math.min(1, dt * 6))),
  );
  astro.rotation.y = t * 0.31;
  astro.rotation.z = t * 0.16;
  anims.forEach((a) => a(t));
  motes.position.y = sin(t * 0.46) * 0.68;
  motes.rotation.y = t * 0.013;
  drizzle.visible = weather === "rain";
  drizzle.position.y = -((t * 5) % 8);
  glowMaterial.opacity = 0.58 + 0.26 * lighting + 0.095 * sin(t * 2);
  lighting = lerp(
    lighting,
    night || (weather === "rain" ? 0.35 : weather === "mist" ? 0.19 : 0),
    Math.min(1, dt * 2),
  );
  daySky.uniforms.night.value = lighting;
  daySky.uniforms.tm.value = t;
  hemi.intensity = 1.72 - 0.88 * lighting;
  hemi.color.set(0xfff6fe).lerp(new T.Color(0xacbaff), lighting);
  sunlight.intensity = 2.05 - lighting * 1.31;
  scene.fog.color.set(0xffdcca).lerp(new T.Color(0x76659f), lighting);
  scene.fog.near = Math.max(10, cam.position.distanceTo(focus) + 6);
  scene.fog.far = scene.fog.near + (weather === "mist" ? 14 : 40);
  labels.forEach((el, i) => {
    let pos = points[i].clone();
    pos.z += sizes[i] * 0.92;
    pos.y = -0.41;
    pos.project(cam);
    el.hidden =
      !wide ||
      preview >= 0 ||
      pos.z > 1 ||
      orbit.zoom > 1.37 ||
      (innerWidth < 620 && orbit.zoom > 0.82 && i % 2 === 0);
    if (!el.hidden)
      el.style.transform = `translate(${((pos.x + 1) * innerWidth) / 2}px,${((1 - pos.y) * innerHeight) / 2}px) translate(-50%,0)`;
  });
  clearView();
  renderer?.render(scene, cam);
  requestAnimationFrame(frame);
}
