import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { scene, uniforms, cam } from './world'
import {
  group,
  box,
  cyl,
  hoop,
  ball,
  tree,
  arch,
  glow,
  updates,
  batch,
  tau,
} from '../objects/shapes'
const world = group()
world.rotation.y = 0.59
const random = T.MathUtils.seededRandom
random(42)
const mist = glow('#fff1e5', 1, 0.16)
mist.fog = false
for (let i = 0; i < 24; i++) {
  const cloud = group(
    world,
    random() * 116 - 58,
    random() * 6 - 5,
    -29 - random() * 22,
  )
  for (let j = 0; j < 5; j++)
    cyl(
      cloud,
      mist,
      j * 1.9,
      random(),
      0,
      1 + random() * 2,
      0.52 + random() * 0.8,
    )
  updates.push((t, dt) => {
    cloud.position.x += dt * 0.23
    if (cloud.position.x > 59) cloud.position.x = -59
  })
  cyl(
    world,
    'lilac',
    (i % 2 ? 1 : -1) * (35 + random() * 38),
    3 + random() * 6,
    -43 - random() * 20,
    0.03,
    9 + random() * 11,
    4 + random() * 7,
    5,
  )
}
for (const [i, [x, y, z, s]] of [
  [-20, 1, -18, 0.71],
  [-12, 4, -31, 0.62],
  [3, 1, -32, 0.58],
  [22, -3, -17, 0.62],
  [31, 3, -32, 0.5],
].entries()) {
  const o = group(world, x, y, z)
  o.scale.setScalar(s)
  cyl(o, 'lilac', 0, -3, 0, 0.14, 6, 3.15, 6)
  cyl(o, 'cream', 0, 0.06, 0, 3.2, 0.32, 3.2, 6)
  if (i % 2) arch(o, 0, 0, 0, 3.6, 5, 1.2, 'blue', 0.59)
  else {
    cyl(o, 'blue', 0, 2, 0, 1.36, 4, 1.36, 10)
    cyl(o, 'lilac', 0, 5.55, 0, 1.67, 3.1, 0, 10)
    ball(o, glow('gold'), 0, 7.3, 0, 0.23)
  }
  tree(o, -1.91, 0, 0.85, 2)
  updates.push((t) => {
    o.position.y = y + 0.35 * Math.sin(t * 0.37 + x)
    o.rotation.y = 0.4 + 0.12 * Math.sin(t * 0.21 + x)
  })
}
for (let i = 0; i < 26; i++) {
  const x = random() * 66 - 33,
    y = random() * 19 - 13,
    z = -random() * 26 - 11,
    r = random() * 0.38 + 0.11
  const o =
    i % 3
      ? box(world, i % 2 ? 'blue' : 'lilac', x, y, z, r, r, r)
      : ball(world, 'pink', x, y, z, r)
  o.userData.dynamic = true
  if (x > 6 && x < 20) o.position.x += 18
  updates.push((t) => {
    o.position.y = y + 0.48 * Math.sin(t * 0.51 + i)
    o.rotation.set(i + t * 0.09, t * 0.12, i)
  })
}
for (const i of [0, 1]) {
  const o = group(world, 16 + i * 4, -1, -25 - i * 13),
    r = 10 + i * 6
  const mat = glow('ivory', 1.3, i ? 0.25 : 0.57)
  hoop(o, mat, 0, 0, 0, r, 0.14)
  hoop(o, mat, 0, 0, 0, r + 0.52, 0.038)
  for (let j = 0; j < 8; j++)
    ball(
      o,
      mat,
      r * Math.sin((j * tau) / 8),
      r * Math.cos((j * tau) / 8),
      0,
      j % 2 ? 0.17 : 0.34,
    )
  updates.push((t) => {
    o.rotation.y = 0.35 + 0.09 * Math.sin(0.19 * t)
    o.rotation.z = t * 0.04
  })
}
const front = group(world, 0, 0, 19)
arch(front, -8.25, 6, 0, 7, 7, 2, 'coral', 1.25)
box(front, 'pink', -8.25, 13, 0, 7.45, 0.49, 2.28)
tree(front, -5.8, 13.25, 0, 1.46)
for (let i = 0; i < 9; i++)
  box(front, 'lilac', 7.6 + i, 9 + Math.min(i, 3) * 0.48, 0, 1, 5, 2)
front.traverse((o) => {
  if (o.isMesh) {
    o.material = o.material.clone()
    o.material.transparent = true
    o.castShadow = false
  }
})
updates.push((t, dt, n, r) => {
  const distanceFromCenter = cam.position.distanceTo({ x: 2, y: 5, z: 0 })
  const angle = Math.atan2(cam.position.x - 2, cam.position.z)
  const a =
    T.MathUtils.smoothstep(cam.position.y / distanceFromCenter, 0.48, 0.59) *
    T.MathUtils.smoothstep(r, 32, 37) *
    T.MathUtils.smoothstep(Math.cos(angle - 0.59), 0.82, 0.99) *
    T.MathUtils.smoothstep(cam.aspect, 0.78, 1.25)
  front.visible = a > 0.01
  front.traverse((o) => {
    if (o.isMesh) o.material.opacity = a
  })
  mist.color.copy(uniforms.haze.value).multiplyScalar(1.42)
})
batch(world)
// Keep the backdrop out of the reflection camera and the local shadow map.
cam.layers.enable(1)
world.traverse((o) => {
  if (o.isMesh) {
    o.layers.set(1)
    o.castShadow = false
    o.receiveShadow = false
  }
})
// The soft-edged foreground motes fade with the framing arch.
const moteMap = new T.CanvasTexture(
  Object.assign(document.createElement('canvas'), { width: 64, height: 64 }),
)
const ctx = moteMap.image.getContext('2d')
const halo = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
halo.addColorStop(0, '#fffede')
halo.addColorStop(0.37, '#ffe3a788')
halo.addColorStop(1, '#ffe3a700')
ctx.fillStyle = halo
ctx.fillRect(0, 0, 64, 64)
const moteMaterial = new T.SpriteMaterial({
  map: moteMap,
  transparent: true,
  depthWrite: false,
})
for (let i = 0; i < 14; i++) {
  const side = i % 2 ? 1 : -1
  const m = new T.Sprite(moteMaterial)
  m.layers.set(1)
  front.add(m)
  m.scale.setScalar(0.19 + 0.26 * random())
  updates.push((t) => {
    const a = t * 0.24 + i
    m.position.set(
      side * (4 + 2 * randomOffsets[i]) + 0.6 * Math.cos(a),
      12 + Math.sin(a) * 1.8,
      i % 3,
    )
    moteMaterial.opacity = 0.8 * front.children[0].material.opacity
  })
}
const randomOffsets = Array.from({ length: 14 }, () => random())
const water = new Reflector(new T.PlaneGeometry(62, 62), {
  textureWidth: 384,
  textureHeight: 384,
  multisample: 0,
})
water.rotation.x = -Math.PI / 2
water.position.y = -4.35
const m = water.material
m.transparent = true
m.depthWrite = false
m.uniforms.clock = uniforms.time
m.uniforms.tint = uniforms.sea
m.vertexShader =
  'varying vec2 coord;\n' + m.vertexShader.replace('vUv =', 'coord=uv; vUv =')
m.fragmentShader =
  `varying vec2 coord;uniform float clock;uniform vec3 tint;
` +
  m.fragmentShader.replace(
    /vec4 base =[^;]+;\s*gl_FragColor =[^;]+;/,
    `
 vec2 q=vUv.xy/vUv.w;
 float wave=sin(coord.y*550.+clock+sin(coord.x*80.))*.002+sin(coord.y*235.+clock*.7)*.003;
 vec3 reflection=texture2D(tDiffuse,q+vec2(wave,wave*.66)).rgb;
 gl_FragColor=vec4(mix(tint,reflection,.48)+wave*1.8,.66*(1.-smoothstep(.17,.47,length(coord-.5))));
`,
  )
scene.add(water)
export { world as landscape }
