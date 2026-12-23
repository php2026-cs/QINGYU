import * as T from 'three'
import { scene, cam } from './sky'
import { group, box, cyl, ball, ring, hero, accents } from './land'
import { local } from './terrain'
import { step } from './physics'
import { note } from './sound'
const labels = [
  ['东风', '南风', '西风'],
  ['晨露', '雨滴', '甘泉'],
  ['咖啡', '牛奶', '蜂蜜'],
  ['低音', '中音', '高音'],
  ['内星', '中星', '外星'],
  ['红光', '金光', '蓝光'],
  ['月石', '小礼盒', '星铃'],
]
const white = new T.MeshBasicMaterial({ color: 0xffedc5 }),
  gold = 0xb89769
const props = []
const cursor = new T.Vector2(),
  ray = new T.Raycaster()
let held = null
const spell = group(scene)
for (let j = 0; j < 2; j++)
  ring(spell, white, 0, 0, 0, 0.55 + j * 0.09, 0.017).rotation.x =
    1.1 + j * 0.64
for (let j = 0; j < 7; j++)
  ball(
    spell,
    white,
    0.63 * Math.cos(j),
    0.23 * Math.sin(j * 2),
    0.63 * Math.sin(j),
    0.047,
  )
function make(i, k, x, z) {
  const g = group(scene, x, 0, z),
    o = group(g, 0, 0.4, 0)
  const color =
    i === 5
      ? [0xb66d57, gold, 0x618d98][k]
      : [accents[i], 0xc3a583, 0x748f95][k]
  if (i === 0 || (i === 6 && k === 1)) {
    box(o, color, 0, 0, 0, 0.63, 0.57, 0.61)
    for (const a of [0, Math.PI / 2])
      box(o, white, 0, 0, 0, 0.12, 0.61, 0.655).rotation.y = a
    ring(o, gold, 0, 0.37, 0, 0.15, 0.04)
  } else if (i === 2) {
    cyl(o, [0x915449, 0xffeecc, gold][k], 0, 0, 0, 0.27, 0.64, 0.37)
    cyl(o, white, 0, 0.35, 0, 0.39, 0.08)
    ring(o, gold, 0.35, 0.03, 0, 0.18, 0.052)
  } else if (i === 3 || (i === 6 && k === 2)) {
    cyl(o, color, 0, 0, 0, 0.41, 0.53, 0.18)
    ball(o, gold, 0, -0.26, 0, 0.13)
    ring(o, gold, 0, 0.32, 0, 0.14, 0.04)
  } else {
    ball(o, i === 1 ? [0x81a1aa, 0x779c94, 0x878a9e][k] : color, 0, 0, 0, 0.36)
    if (i === 1) cyl(o, 0xa8c2c0, 0, 0.31, 0, 0.32, 0.49, 0.015)
    else ring(o, white, 0, 0, 0, 0.47, 0.039).rotation.x = 1
    ball(o, white, -0.11, 0.16, 0.27, 0.084)
  }
  ring(g, white, 0, 0.035, 0, 0.44, 0.009).rotation.x = Math.PI / 2
  const item = {
    i,
    k,
    g,
    o,
    name: labels[i][k],
    home: g.position.clone(),
    v: new T.Vector3(),
    sleep: true,
  }
  props.push(item)
}
for (let i = 0; i < 6; i++) {
  // Off-axis still lifes keep the centre of each courtyard open.
  ;[
    [-3.35, 1.5],
    [-3.88, 2.52],
    [3.58, 3.43],
  ].forEach(([x, z], k) => make(i, k, ...local(i, x, z)))
}
make(6, 0, -1.84, 3.82)
make(6, 1, 1.84, 3.82)
make(6, 2, 5.9, -0.23)
const range = (a) => a.g.position.distanceTo(hero.position)
function restore(a) {
  a.g.position.copy(a.home)
  a.v.setScalar(0)
  a.sleep = true
}
function pick(a, tell) {
  if (range(a) > 3.6) return tell('再靠近一点 · ' + a.name)
  if (held) return tell('先放下' + held.name)
  held = a
  a.sleep = false
  a.v.setScalar(0)
  note(4)
  note(6, 0.14)
  tell(a.name + ' · 已悬浮跟随')
}
export function tap(e, tell) {
  cursor.set(
    (e.clientX / innerWidth) * 2 - 1,
    1 - (e.clientY / innerHeight) * 2,
  )
  ray.setFromCamera(cursor, cam)
  const hit = ray.intersectObjects(
    props.filter((a) => a.g.visible).map((a) => a.g),
  )[0]
  if (!hit) return
  const a = props.find(
    (a) => hit.object.parent === a.g || hit.object.parent === a.o,
  )
  if (a === held) drop()
  else if (a) pick(a, tell)
}
export function drop() {
  if (!held) return
  held.v.set(0, 1, 0)
  held = null
  note(1)
}
export function action(tell, limit) {
  if (held) return { label: '放下 · ' + held.name, run: drop }
  let best = null,
    d = Math.min(limit, 2.7)
  for (const a of props) {
    if (range(a) < d) {
      best = a
      d = range(a)
    }
  }
  if (best) return { label: '拾取 · ' + best.name, run: () => pick(best, tell) }
}
export function physics(dt) {
  for (const a of props) {
    if (a === held) continue
    const h = hero.position,
      pos = a.g.position
    const dx = pos.x - h.x,
      dz = pos.z - h.z,
      d = Math.hypot(dx, dz)
    if (h.y < pos.y + 0.69 && h.y + 1.6 > pos.y && d < 0.68 && d > 0.001) {
      a.sleep = false
      a.v.x += (dx / d) * (0.68 - d) * dt * 290
      a.v.z += (dz / d) * (0.68 - d) * dt * 290
    }
    if (a.sleep) continue
    const p = a.g.position
    if (step(p, a.v, dt, 0.36, 0.34) && a.v.lengthSq() < 0.005) a.sleep = true
    if (p.y < -5) restore(a)
  }
}
export function magic(t, dt, yaw) {
  spell.visible = !!held
  if (held) {
    const aim = hero.position
      .clone()
      .add(
        new T.Vector3(1.12, 1.36 + 0.15 * Math.sin(3 * t), 0.2).applyAxisAngle(
          new T.Vector3(0, 1, 0),
          yaw,
        ),
      )
    const p = held.g.position
    if (p.distanceTo(aim) > 5) p.copy(aim)
    p.lerp(aim, 1 - Math.exp(-dt * 10))
    spell.position.copy(p)
    spell.position.y += 0.4
    spell.rotation.y = t * 1.8
  }
  for (const [j, a] of props.entries()) {
    a.g.visible = a === held || range(a) < 23
    if (!a.g.visible) continue
    a.o.rotation.y = j + (a === held ? t * 0.7 : 0.08 * Math.sin(t + j))
    a.o.position.y = 0.41 + (a.sleep ? 0.055 * Math.sin(t * 2 + j) : 0)
    a.g.children[1].visible = a.sleep
  }
}
