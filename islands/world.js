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
  brown = 0x855960;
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
const hemi = new T.HemisphereLight(0xfff6fe, 0xe1dafa, 1.7),
  sunlight = new T.DirectionalLight(0xfff1df, 2.05);
sunlight.position.set(-12, 18, 6);
scene.add(hemi, sunlight);
if (renderer) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  sunlight.castShadow = true;
  Object.assign(sunlight.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 0.1, far: 55 });
  sunlight.shadow.camera.updateProjectionMatrix();
  sunlight.shadow.mapSize.set(2048, 2048);
  sunlight.shadow.bias = -0.00018;
  sunlight.shadow.normalBias = 0.023;
}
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
      geo("s", () => new T.SphereGeometry(1, 32, 20)),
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
// Six silhouettes. Each doorway is cut from one continuous wall.
function gate(p, col, x, z, w, h, depth, opening, spring, angle = 0) {
  const g = group(p, x, 0, z);
  g.rotation.y = angle;
  const shape = new T.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(-opening, 0);
  shape.lineTo(-opening, spring);
  shape.absarc(0, spring, opening, pi, 0, true);
  shape.lineTo(opening, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h);
  shape.lineTo(-w / 2, h);
  shape.closePath();
  mesh(
    g,
    new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 36 }),
    col,
    0,
    0,
    -depth / 2,
  );
  return g;
}
function cypress(p, x, z, h, c = teal) {
  const g = group(p, x, 0, z);
  cyl(g, 0x976b66, 0, h * 0.123, 0, h * 0.022, h * 0.246, h * 0.014);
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
  ];
  mesh(
    g,
    geo(
      "leaf",
      () =>
        new T.LatheGeometry(
          new T.SplineCurve(profile.map(([a, b]) => new T.Vector2(a, b))).getPoints(40),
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
  );
}
function stair(p, x, z, n, width, step, height, angle, c = ivory) {
  const g = group(p, x, 0, z);
  g.rotation.y = angle;
  for (let i = 0; i < n; i++)
    box(g, c, 0, (height * (i + 1)) / 2, -step * (i + 0.5), width, height * (i + 1), step + 0.001);
  return g;
}
let bases = points.map((pt, i) => {
  const p = group(staticRoot, ...pt.toArray()),
    base = group(p),
    r = sizes[i];
  const col = [0xf4bbac, 0xf4c6bf, 0xadd2d6, 0x9ac7c1, 0xc5bfdf, 0xf1bdac][i];
  base.rotation.y = [-0.5, 0.52, -0.48, 0.58, -0.55, 0.58][i];
  if (i === 1 || i === 4) {
    cyl(base, col, 0, -5.6, 0, r * 0.9, 10.8, r * 0.9, 80);
    cyl(base, ivory, 0, -0.11, 0, r * 0.9, 0.22, r * 0.9, 80);
  } else {
    let side = r * 1.62;
    box(base, col, 0, -5.6, 0, side, 10.8, side);
    box(base, ivory, 0, -0.11, 0, side, 0.22, side);
  }
  return p;
});
for (let i = 0; i < 5; i++) {
  let p = points[i],
    q = points[i + 1],
    u = q.clone().sub(p).normalize(),
    length = p.distanceTo(q) - 4.2;
  let start = p.clone().addScaledVector(u, 2.1),
    g = group(staticRoot, ...start.toArray());
  g.rotation.y = Math.atan2(u.x, u.z);
  box(g, ivory, 0, -0.142, length / 2, 1.68, 0.27, length);
  box(g, [rose, blue, mint, lilac, rose][i], 0, -0.52, length / 2, 1.68, 0.49, length);
  // Deep stone spans, no separate pickets or finials.
  let g2 = group(g, 0, -4.3, length / 2);
  g2.rotation.y = pi / 2;
  gate(
    g2,
    [rose, blue, mint, lilac, rose][i],
    0,
    0,
    length,
    3.55,
    1.62,
    (length - 2.55) * 0.48,
    3.14 - (length - 2.55) * 0.48,
  );
}
const glowOrb = (g, x, y, z, r) => ball(g, white, x, y, z, r);
// Departure: a single peach portal, with a floating seed of light.
{
  const p = bases[0],
    wall = gate(p, coral, 0, -1.1, 3.02, 4.06, 0.72, 0.94, 1.98, -0.49);
  glowOrb(wall, 0, 1.9, 0, 0.31);
  cypress(p, 1.9, 0.38, 2.08);
  flatRing(p, 0xeab999, 0, 0.012, 0.52, 0.85, 0.02);
}
// A quiet garden. The petals unfurl around a single gold centre.
let buds = [];
{
  const p = bases[1];
  cypress(p, -1.96, -0.47, 3.88);
  cypress(p, -0.83, -1.88, 2.52, green);
  cypress(p, 1.91, -1.13, 1.86, green);
  for (let i = 0; i < 9; i++) {
    let a = (i - 4) * 0.308,
      x = 2.81 * sin(a),
      z = 2.81 * cos(a);
    let sprout = group(scene, points[1].x + x, 0, points[1].z + z);
    cyl(sprout, teal, 0, 0.26, 0, 0.018, 0.52);
    let leaf = ball(sprout, green, 0.065, 0.24, 0, 0.045, 0.129, 0.031);
    leaf.rotation.z = -0.64;
    let head = group(sprout, 0, 0.54, 0);
    buds.push(head);
    head.rotation.x = -0.56;
    head.rotation.y = a * 0.68;
    for (let j = 0; j < 5; j++) {
      let b = (j * tau) / 5;
      let petal = ball(
        head,
        i % 3 === 1 ? ivory : 0xf69e91,
        0.105 * sin(b),
        0.105 * cos(b),
        0,
        0.078,
        0.132,
        0.039,
      );
      petal.rotation.z = -b;
    }
    ball(head, gold, 0, 0, 0.043, 0.065);
  }
}
// Cafe: one shallow dome, a shaded porch, one table and two cups.
{
  const p = bases[2],
    house = group(p, -0.57, 0, -1.24);
  house.rotation.y = 0.44;
  gate(house, 0xf3bdae, 0, 0.43, 2.98, 2.69, 1.66, 0.65, 1.26);
  box(house, 0x789698, 0, 1.21, -0.44, 2.96, 2.42, 0.08);
  mesh(house, new T.SphereGeometry(1, 48, 24, 0, tau, 0, pi / 2), green, 0, 2.68, 0.39, 1.46, 1.34, 1.46);
  cyl(house, gold, 0, 4.18, 0.39, 0.035, 0.38);
  ball(house, gold, 0, 4.39, 0.39, 0.102);
  cypress(p, -2.25, -0.16, 2.27, teal);
  let table = group(p, 1.73, 0, 1.25);
  cyl(table, teal, 0, 0.39, 0, 0.13, 0.78);
  cyl(table, ivory, 0, 0.79, 0, 0.56, 0.1);
  for (let k of [-1, 1]) {
    cyl(table, rose, 0.24 * k, 0.93, 0, 0.091, 0.18, 0.12);
    cyl(table, brown, 0.24 * k, 1.023, 0, 0.096, 0.005);
  }
}
// Forest: a flight of stairs and a narrow door framing a crescent.
{
  const p = bases[3],
    g = group(p, 0, 0, -0.14);
  g.rotation.y = -0.26;
  stair(g, 0, 0.1, 6, 1.62, 0.27, 0.165, 0);
  const moon = group(g, 0, 0.99, -1.98);
  gate(moon, 0x92c7be, 0, 0, 2.86, 3.94, 0.94, 0.85, 1.96);
  box(g, 0x92c7be, 0, 0.5, -1.99, 2.86, 1, 0.94);
  ring(moon, white, 0, 1.8, 0, 0.39, 0.058, pi * 1.43).rotation.z = 0.7;
  for (let [x, z, h, c] of [
    [-2.12, -0.34, 3.18, teal],
    [-1.42, 0.05, 1.84, green],
    [1.68, -1.82, 3.68, teal],
    [2.24, -0.38, 2.17, green],
  ])
    cypress(p, x, z, h, c);
}
// Observatory: one slow orbit and an off-centre moon.
let astro = group(scene, points[4].x, 2.45, points[4].z - 0.98);
{
  let p = bases[4];
  cyl(p, lilac, 0, 0.39, -0.98, 0.91, 0.78);
  ring(astro, gold, 0, 0, 0, 1.64, 0.065);
  glowOrb(astro, 0, 0, 0, 0.67);
  ball(astro, coral, 1.64, 0, 0, 0.204);
  cypress(p, 2.04, 0.08, 1.57, green);
  flatRing(p, lilac, 0, 0.02, -0.15, 2.36, 0.031);
}
// Lighthouse: a faceted shaft, an open lantern and a jade roof.
{
  const p = bases[5],
    g = group(p, 0.94, 0, -0.59);
  g.rotation.y = 0.58;
  box(g, 0xf3b4a0, 0, 2.31, 0, 2.45, 4.62, 2.45);
  for (let k of [0, 1]) {
    let side = group(g);
    side.rotation.y = (-k * pi) / 2;
    box(side, 0x945e71, 0, 2.93, 1.227, 0.21, 1.59, 0.012);
  }
  box(g, ivory, 0, 4.73, 0, 2.77, 0.22, 2.77);
  for (let x of [-1, 1]) for (let z of [-1, 1]) box(g, ivory, x, 5.66, z, 0.18, 1.66, 0.18);
  glowOrb(g, 0, 5.65, 0, 0.53);
  cyl(g, teal, 0, 7.37, 0, 2.06, 1.8, 0.001, 4).rotation.y = pi / 4;
  cyl(g, gold, 0, 8.41, 0, 0.03, 0.46);
  ball(g, gold, 0, 8.69, 0, 0.11);
  cypress(p, -1.84, 0.16, 2.31);
  cypress(p, -1.96, 0.95, 1.39, green);
}

let starfield = new T.BufferGeometry(),
  dust = [];
for (let i = 0; i < 170; i++) dust.push(rand() * 62 - 31, rand() * 23 - 9, rand() * 58 - 29);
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
 vec3 dawn=mix(vec3(.931,.863,.892),vec3(1.,.915,.834),smoothstep(.03,.59,t));
 dawn=mix(dawn,vec3(.734,.843,.902),smoothstep(.54,1.06,t));
 vec3 col=mix(dawn,mix(vec3(.405,.419,.632),vec3(.136,.18,.352),smoothstep(.1,1.,t)),night);
 vec2 q=(v-vec2(.787,.766))*vec2(aspect,1.);
 float r=length(q);
 col+=vec3(.10,.08,.035)*exp(-r*5.);
 col=mix(col,vec3(1.,.993,.92),1.-smoothstep(.047,.049,r));
 // Broad layers of drifting haze, drawn without billboards.
 for(int j=0;j<4;j++){
 float i=float(j),x=mod(i,2.)<.5?v.x:1.-v.x;
 float h=.712-i*.117+sin(7.*x+i*4.+tm*.035)*.017;
 float edge=1.-smoothstep(.03,.43,x+.06*cos(i*3.+tm*.023));
 float mask=smoothstep(h-.088,h,t)*(1.-smoothstep(h,h+.005,t));
 col+=vec3(.042,.051,.046)*mask*edge;
 }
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

  if (!mat.transparent) {
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, daySky.uniforms);
      const mistFunction = daySky.fragmentShader
        .replace("varying vec2 v;", "")
        .replace("void main()", "vec3 airColor(vec2 v)")
        .replace("gl_FragColor=vec4(col,1.);", "return col;");
      shader.vertexShader =
        "varying vec4 projectedPos;varying float heightY;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\n projectedPos=gl_Position; heightY=(instanceMatrix*vec4(transformed,1.)).y;",
        );
      shader.fragmentShader =
        mistFunction +
        "varying vec4 projectedPos;varying float heightY;\n" +
        shader.fragmentShader.replace(
          "#include <fog_fragment>",
          "#include <fog_fragment>\n gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(.5+.5*projectedPos.xy/projectedPos.w),smoothstep(0.1,8.25,-heightY));",
        );
    };
  }
  let set = new T.InstancedMesh(sample.geometry, mat, list.length);
  list.forEach((m, i) => {
    set.setMatrixAt(i, m.matrixWorld);
    bindProp(m, set, i);
    if (!mat.transparent) set.setColorAt(i, m.material.color);
  });
  set.castShadow = set.receiveShadow = !mat.transparent && !mat.isMeshBasicMaterial;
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
bloom(12.5, 5.65, 6.31, 3.3);
bloom(9.65, 2.45, -6.18, 2.5);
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

let orbit = { yaw: 0, pitch: 0.598, zoom: 1, x: 0, z: 0 },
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
  baseDist = Math.max(59, 73 / cam.aspect) + 5;
}
resize();
addEventListener("resize", resize);
function home() {
  orbit = { yaw: 0, pitch: 0.598, zoom: 1, x: 0, z: 0 };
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
  astro.rotation.y = 0.48 * sin(t * 0.23);
  astro.rotation.z = t * 0.21;
  anims.forEach((a) => a(t));
  motes.position.y = sin(t * 0.46) * 0.68;
  motes.rotation.y = t * 0.013;
  drizzle.visible = weather === "rain";
  drizzle.position.y = -((t * 5) % 8);
  glowMaterial.opacity = 0.26 + 0.49 * lighting + 0.05 * sin(t * 2);
  lighting = lerp(
    lighting,
    night || (weather === "rain" ? 0.35 : weather === "mist" ? 0.19 : 0),
    Math.min(1, dt * 2),
  );
  daySky.uniforms.night.value = lighting;
  daySky.uniforms.tm.value = t;
  hemi.intensity = 2.05 - 1.1 * lighting;
  hemi.color.set(0xfffcff).lerp(new T.Color(0xacbaff), lighting);
  sunlight.intensity = 1.63 - lighting * 0.86;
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
