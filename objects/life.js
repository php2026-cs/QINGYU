import * as T from 'three'
import { group, ball, box, glow, updates, tau } from './shapes'
import { target } from '../interaction/path'
import { note } from '../audio/sound'
import { scene } from '../scene/world'
const seed = T.MathUtils.seededRandom
const dust = new T.InstancedMesh(
  new T.OctahedronGeometry(),
  glow('gold', 2, 0.82),
  185,
)
const petals = new T.InstancedMesh(
  new T.SphereGeometry(1, 7, 5),
  new T.MeshLambertMaterial({ color: 0xff9e92, side: T.DoubleSide }),
  48,
)
scene.add(dust, petals)
const obj = new T.Object3D()
for (const set of [dust, petals]) {
  set.frustumCulled = false
  const flakes = Array.from({ length: set.count }, () => [
    seed() * 42 - 21,
    seed() * 23,
    seed() * 35 - 12,
    seed(),
  ])
  updates.push((t) => {
    flakes.forEach(([x, y, z, k], i) => {
      const u = (y + t * (0.22 + k * 0.38)) % 23
      obj.position.set(
        x + Math.sin(t * 0.5 + i),
        u - 5,
        z + Math.cos(i + t * 0.24),
      )
      obj.rotation.set(k + t * 0.62, i + t * 0.55, i)
      const a = Math.min(1, u, 23 - u)
      if (set === petals) obj.scale.set(0.15 * a, 0.026 * a, 0.069 * a)
      else obj.scale.setScalar((0.029 + 0.019 * Math.cos(i + t * 2)) * a)
      if (i < 15 && set === dust)
        obj.position.set(
          1 + ((i / 15 + t * 0.21) % 1) * 4,
          1.1 + 0.16 * Math.sin(i + t * 2),
          4.9,
        )
      obj.updateMatrix()
      set.setMatrixAt(i, obj.matrix)
    })
    set.instanceMatrix.needsUpdate = true
  })
}
function flock(count, near) {
  const birds = group()
  let age = 0,
    flying = near
  for (let i = 0; i < count; i++) {
    const b = group(birds, i * 0.58, (i % 2) * 0.12, (i % 2) * 0.38)
    ball(b, 'ivory', 0, 0, 0, 0.15).scale.z = 0.26
    box(b, 'gold', 0, 0.04, 0.26, 0.085, 0.07, 0.1)
    for (const s of [-1, 1]) {
      const wing = group(b)
      ball(wing, 'ivory', s * 0.29, 0, 0, 0.1).scale.set(0.34, 0.041, 0.125)
      updates.push(
        (t) =>
          (wing.rotation.z = s * (flying ? 0.76 * Math.sin(t * 7 + i) : -0.32)),
      )
    }
  }
  if (!near)
    target(birds, () => {
      flying = true
      note(4)
      note(6, 0.21)
    })
  updates.push((t, dt) => {
    if (near) {
      const u = (t + 6) % 37
      birds.position.set(-22 + u * 3, 9 + Math.sin(t), 17 - u * 1.6)
      birds.rotation.y = 2
      birds.visible = u < 16
    } else {
      if (flying) age += dt
      const s = Math.sin((Math.PI * age) / 12)
      birds.position.set(
        6 + Math.sin((tau * age) / 12) * 5,
        4.21 + 6 * s,
        5.3 - 7 * s,
      )
      if (age > 12) {
        age = 0
        flying = false
      }
    }
  })
}
flock(3, false)
flock(2, true)
