import * as T from 'three'
import { cam, renderer, scene } from '../scene/world'
import {
  group,
  box,
  cyl,
  ball,
  hoop,
  updates,
  shine,
  glow,
  tau,
} from '../objects/shapes'
import { bridge, slider } from '../objects/palace'
import { walk, busy, gates, target, targets } from './path'
import { controls } from './orbit'
const ray = new T.Raycaster(),
  cursor = new T.Vector2()
let over = null,
  ready = false
export function enable() {
  ready = true
}
function pick(e) {
  if (!ready) return
  cursor.set((e.x / innerWidth) * 2 - 1, 1 - (e.y / innerHeight) * 2)
  ray.setFromCamera(cursor, cam)
  const hits = targets
    .map((item) => ({ item, hit: ray.intersectObject(item.o, true)[0] }))
    .filter((x) => x.hit)
  hits.sort(
    (a, b) =>
      Number(!!a.item.node) - Number(!!b.item.node) ||
      a.hit.distance - b.hit.distance,
  )
  return hits[0]?.item
}
function hover(item) {
  over = item
  renderer.domElement.style.cursor = item ? 'pointer' : 'grab'
}
const aim = hoop(scene, glow('gold', 1.9, 0), 0, 0, 0, 0.41, 0.021)
aim.rotation.x = Math.PI / 2
aim.castShadow = false
updates.push((t, dt) => {
  const dest = over?.node
  aim.material.opacity = T.MathUtils.damp(
    aim.material.opacity,
    dest ? 0.78 : 0,
    10,
    dt,
  )
  if (dest) aim.position.copy(dest.p).y += 0.09
  aim.visible = aim.material.opacity > 0.01
  aim.scale.setScalar(1 + 0.15 * Math.sin(2 * t))
})
const effects = []
function ripple(p, count = 0) {
  const o = group(scene, p.x, p.y + 0.09, p.z)
  const mat = glow('gold', 2, 0.85)
  const ring = hoop(o, mat, 0, 0, 0, 1, 0.025)
  ring.rotation.x = Math.PI / 2
  for (let i = 0; i < count; i++) ball(o, mat, 0, 0, 0, 0.044)
  effects.push({ o, mat, ring, age: 0 })
}
updates.push((t, dt) => {
  for (let j = effects.length - 1; j >= 0; j--) {
    const e = effects[j],
      u = (e.age += dt * 0.65)
    e.ring.scale.setScalar(0.1 + 1.54 * (1 - (1 - u) ** 3))
    e.mat.opacity = Math.max(0, 1 - u)
    e.o.children.forEach((o, i) => {
      if (i)
        o.position.set(
          Math.cos(i * 4) * u * 1.6,
          u * (i % 6) * 0.6,
          Math.sin(i * 4) * u * 1.6,
        )
    })
    if (u >= 1) {
      scene.remove(e.o)
      e.ring.geometry.dispose()
      e.mat.dispose()
      effects.splice(j, 1)
    }
  }
})
function interact(o, action, drag) {
  const item = target(o, action, drag),
    y = o.position.y
  let lift = 0
  const mats = []
  o.traverse((m) => {
    if (m.material?.emissive) {
      m.material = m.material.clone()
      mats.push(m.material)
    }
  })
  updates.push((t, dt) => {
    lift = T.MathUtils.damp(lift, +(over === item), 9, dt)
    o.position.y = y + lift * 0.14
    mats.forEach((m) =>
      m.emissive.setRGB(0.26 * lift, 0.13 * lift, 0.06 * lift),
    )
  })
}
const ease = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2)
export function play(sound, note) {
  function reward(o) {
    ripple(o.getWorldPosition(new T.Vector3()), 22)
    for (let i = 0; i < 4; i++) note(i + 1, i * 0.13)
  }
  controls({
    sound,
    pick,
    hover,
    click(item) {
      if (!ready) return
      if (!item) {
        note(0)
        return
      }
      if (item.node) {
        if (walk(item.node)) {
          ripple(item.node.p)
          note(2)
        } else {
          note(0)
          ripple(
            (item.node.p.x < 0 ? wheel : slider).getWorldPosition(
              new T.Vector3(),
            ),
          )
        }
      } else item.action()
    },
  })
  const wheel = group(scene, -4.38, 2.96, 2.96)
  wheel.rotation.y = 0.59
  const dial = group(wheel)
  cyl(wheel, 'berry', 0, -0.53, 0, 0.105, 1.04)
  hoop(dial, 'berry', 0, 0, 0, 0.64, 0.117)
  hoop(dial, shine, 0, 0, 0.1, 0.64, 0.042)
  for (let i = 0; i < 3; i++)
    box(dial, 'gold', 0, 0, 0, 0.08, 1.26, 0.1).rotation.z = (i * tau) / 6
  ball(dial, shine, 0, 0, 0.1, 0.2)
  ball(dial, 'coral', 0, 0.64, 0.22, 0.19)
  let desired = [0, 0],
    progress = [0, 0],
    turn = 0
  function toggle(i) {
    if (busy(i)) return
    gates[i] = false
    desired[i] = 1 - desired[i]
    reward(i ? slider : wheel)
  }
  interact(
    wheel,
    () => toggle(0),
    (dx, end) => {
      turn += dx * 0.018
      if (end) {
        toggle(0)
        turn = 0
      }
    },
  )
  const switcher = group(slider)
  box(switcher, 'teal', 0, 0.43, 0, 0.93, 0.86, 0.93)
  box(switcher, shine, 0, 0.88, 0, 0.68, 0.07, 0.68).rotation.y = 0.785
  for (const side of [-1, 1])
    box(switcher, 'gold', 0, 0.47, side * 0.47, 0.36, 0.36, 0.04).rotation.z =
      0.785
  interact(switcher, () => toggle(1))
  target(slider, () => toggle(1))
  updates.push((t, dt) => {
    for (let i = 0; i < 2; i++) {
      progress[i] += T.MathUtils.clamp(
        desired[i] - progress[i],
        -dt * 0.68,
        dt * 0.68,
      )
      gates[i] = progress[i] === 1
    }
    dial.rotation.z = T.MathUtils.damp(
      dial.rotation.z,
      turn + ease(progress[0]) * Math.PI,
      10,
      dt,
    )
    bridge.rotation.y = ((1 - ease(progress[0])) * Math.PI) / 2
    slider.position.x = 9 - 2 * ease(progress[1])
  })
  function flower(x, y, z, size) {
    const o = group(scene, x, y, z),
      petals = []
    o.scale.setScalar(size)
    cyl(o, 'green', 0, 0.4, 0, 0.088, 0.8)
    cyl(o, 'teal', 0, 0.18, 0, 0.54, 0.34, 0.36, 10)
    const pearl = ball(o, shine, 0, 0.98, 0, 0.26)
    for (let i = 0; i < 8; i++) {
      const pivot = group(o, 0, 0.68, 0)
      pivot.rotation.y = (i * tau) / 8
      const hinge = group(pivot, 0, 0, 0.18)
      const petal = ball(hinge, i % 2 ? 'pink' : 'coral', 0, 0.55, 0.16, 1)
      petal.scale.set(0.26, 0.64, 0.18)
      petal.rotation.x = -0.18
      petals.push(hinge)
    }
    let open = false,
      u = 0
    interact(o, () => {
      open = !open
      reward(o)
    })
    updates.push((t, dt) => {
      u = T.MathUtils.clamp(u + dt * (open ? 1 : -1), 0, 2)
      petals.forEach(
        (p, i) =>
          (p.rotation.x = 1.33 * ease(T.MathUtils.clamp(u - i * 0.125, 0, 1))),
      )
      pearl.position.y = 1 + u * 0.25 + 0.05 * Math.sin(t * 2)
    })
  }
  flower(6.3, 4, -2.4, 1.23)
  flower(-7.23, 7, -1.9, 0.77)
  flower(-2.6, 2, 4.25, 0.53)
  const music = group(scene, -10.6, 2.88, 1.96)
  const gem = box(music, shine, 0, 0, 0, 0.69, 0.69, 0.69)
  gem.rotation.z = 0.785
  hoop(music, 'gold', 0, 0, 0, 0.76, 0.033)
  updates.push((t) => (gem.rotation.y = t * 0.66))
  interact(music, () => reward(music))
}
