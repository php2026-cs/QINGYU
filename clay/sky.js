import * as T from 'three'
import { seascape } from './seascape'
import { colors, transition, weights, lamplight } from './palette'
import { wind } from './finishes'
export const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(50, 1, 0.2, 205),
  renderer = new T.WebGLRenderer({ antialias: true })
document.body.append(renderer.domElement)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const light = new T.DirectionalLight(0xffffff, 2.42),
  fill = new T.HemisphereLight(0xffffff, 0xffffff, 1.68)
light.position.set(14, 19, 5)
light.castShadow = true
light.shadow.mapSize.set(1024, 1024)
Object.assign(light.shadow.camera, {
  left: -17,
  right: 17,
  top: 17,
  bottom: -17,
  far: 55,
})
light.shadow.normalBias = 0.035
light.shadow.intensity = 0.49
const porch = new T.PointLight(0xffbf75, 0, 6, 1.65)
porch.position.set(-2.15, 1.78, -1.18)
const lantern = new T.PointLight(0xffd597, 0, 4.8, 1.6)
scene.add(light, light.target, fill, porch, lantern)
// Keep the sun direction fixed while the shadow camera follows the current
// district. The footprint stays small enough for a 1024px map on tablets.
const sunOffset = new T.Vector3(21, 30, 7)
const right = new T.Vector3(),
  up = new T.Vector3()
const texel =
  (light.shadow.camera.right - light.shadow.camera.left) /
  light.shadow.mapSize.x
function lightCourt(p) {
  // Quantize only in the shadow plane, avoiding shimmer when walking.
  const target = light.target.position.set(p.x, 2, p.z)
  right.crossVectors(light.up, sunOffset).normalize()
  up.crossVectors(sunOffset, right).normalize()
  for (const axis of [right, up]) {
    const d = target.dot(axis)
    target.addScaledVector(axis, Math.round(d / texel) * texel - d)
  }
  light.position.copy(light.target.position).add(sunOffset)
}
scene.fog = new T.Fog(0, 13, 63)
export const uniforms = {
  sky: { value: colors[0] },
  haze: { value: colors[1] },
  sea: { value: colors[2] },
  ratio: { value: 1 },
  night: { value: 0 },
  time: { value: 0 },
}
const updateSea = seascape(scene, uniforms)
const skyPaths = [
  [0.49, 0.142, -1],
  [0.37, 0.046, -1],
  [0.493, 0.089, -1],
].map((p) => new T.Vector3(...p).normalize())
const solarPositions = [
  [21, 30, 7],
  [26, 15, -6],
  [17, 26, -12],
].map((p) => new T.Vector3(...p))
let mode = 0
export function cycle() {
  mode = (mode + 1) % 3
  return mode
}
export function atmosphere(t, dt, p) {
  const f = 1 - Math.exp(-dt * 1.04)
  transition(mode, f)
  wind.value = t
  const dusk = mode === 1
  sunOffset.lerp(solarPositions[mode], f)
  lightCourt(p)
  lantern.position.copy(p)
  lantern.position.y += 2.15
  lantern.position.z += 0.8
  lantern.intensity = lamplight.value * 1.84
  porch.intensity = lamplight.value * 5.8
  light.shadow.intensity = T.MathUtils.lerp(
    light.shadow.intensity,
    dusk ? 0.57 : 0.47,
    f,
  )
  fill.intensity = T.MathUtils.lerp(fill.intensity, mode === 2 ? 1.16 : 1.76, f)
  uniforms.sunDir.value.lerp(skyPaths[mode], f).normalize()
  scene.fog.color.copy(colors[3]).lerp(colors[1], 0.14)
  light.color.copy(colors[4])
  fill.color.copy(colors[5])
  fill.groundColor.copy(colors[6])
  uniforms.time.value = t
  uniforms.night.value = T.MathUtils.lerp(
    uniforms.night.value,
    Number(mode === 2),
    f,
  )
  light.intensity = 2.38 - uniforms.night.value * 1.14 - weights.z * 0.37
  updateSea(cam, t)
}
