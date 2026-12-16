import * as T from 'three'
import { scene, cam } from './sky'
import { group, box, cyl, ball, ring, hero, stages, accents } from './land'
import { local, islandAt } from './terrain'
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
const quests = [
  '把三股风送进金环，让帆船升空',
  '带水滴走过金环，浇灌花圃',
  '在金环调一杯咖啡 · 咖啡 → 牛奶 → 蜂蜜',
  '在月门下演奏 · 中音 → 低音 → 高音',
  '把行星送回轨道 · 由内到外',
  '收集三色光，启动巡海灯',
]
const verbs = ['扬帆', '浇水', '调制', '演奏', '归位', '点灯']
const results = [
  '云帆起航',
  '花园盛放',
  '蜂蜜拿铁',
  '月之回响',
  '三星归位',
  '长夜灯明',
]
const order = [null, null, [0, 1, 2], [1, 0, 2], [0, 1, 2], null]
const powers = [
  '乘风跃起',
  '召唤花雨',
  '疾跑 15 秒',
  '重奏月曲',
  '切换天色',
  '灯光传送回家',
]
const petals = new T.InstancedMesh(
  new T.OctahedronGeometry(0.14),
  new T.MeshBasicMaterial({ color: 0xff90a0 }),
  90,
)
scene.add(petals)
let rain = 0
function invoke(i, tell) {
  if (i === 1) rain = 5
  const melody = i === 3 ? [2, 0, 4, 5, 3, 2, 4, 7] : [2, 4, 6]
  melody.forEach((n, j) => note(n, 0.22 * j))
  tell(powers[i])
}
const key = 'clay-seven-badges-v1'
const saved = Number(localStorage.getItem(key)) || 0
const white = new T.MeshBasicMaterial({ color: 0xfff8c2 }),
  gold = 0xeaaa55
const props = []
const cursor = new T.Vector2(),
  ray = new T.Raycaster()
let held = null,
  flash = 0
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
const pulse = ring(scene, white, 0, 0, 0, 1, 0.045)
pulse.rotation.x = Math.PI / 2
function make(i, k, x, z) {
  const g = group(scene, x, 0, z),
    o = group(g, 0, 0.4, 0)
  const color =
    i === 5
      ? [0xff7263, gold, 0x61adf7][k]
      : [accents[i], 0xffbd74, 0x6faad5][k]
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
    ball(o, i === 1 ? [0x6cbaeb, 0x65ced8, 0x9685d4][k] : color, 0, 0, 0, 0.36)
    if (i === 1) cyl(o, 0x8ad8ee, 0, 0.31, 0, 0.32, 0.49, 0.015)
    else ring(o, white, 0, 0, 0, 0.47, 0.039).rotation.x = 1
    ball(o, white, -0.11, 0.16, 0.27, 0.084)
  }
  ring(g, white, 0, 0.035, 0, 0.49, 0.023).rotation.x = Math.PI / 2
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
stages.forEach((stage, i) => {
  stage.mask = saved & (1 << i) ? 7 : 0
  stage.charge = stage.mask ? 3 : 0
  ;[
    [-3, 2.6],
    [-1.05, 4.55],
    [3, 2.6],
  ].forEach(([x, z], k) => make(i, k, ...local(i, x, z)))
})
make(6, 0, -1.84, 3.82)
make(6, 1, 1.84, 3.82)
make(6, 2, 5.9, -0.23)
const range = (a) => a.g.position.distanceTo(hero.position)
const onPad = (i) =>
  Math.hypot(
    ...local(i, 0, 0).map((x, j) => x - hero.position[j ? 'z' : 'x']),
  ) < 1.95 && hero.position.y >= 0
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
function deliver(i, tell) {
  const s = stages[i],
    k = held.k
  if (order[i] && order[i][s.charge % 3] !== k)
    return tell('下一件需要' + labels[i][order[i][s.charge % 3]])
  if (s.mask === 7) {
    s.mask = 0
    s.charge = 0
  }
  if (s.mask & (1 << k)) return tell('已经收集过了，换一件试试')
  s.mask |= 1 << k
  s.charge++
  s.spin += Math.PI * 0.67
  note(i === 3 ? k * 2 : s.charge)
  flash = 1
  const [x, z] = local(i, 0, 0)
  pulse.position.set(x, 0.11, z)
  restore(held)
  held = null
  if (s.charge === 3) {
    localStorage.setItem(
      key,
      String((Number(localStorage.getItem(key)) || 0) | (1 << i)),
    )
    ;[3, 5, 7].forEach((n, j) => note(n, 0.2 + j * 0.17))
    tell(results[i] + ' · 岛图已盖章')
  } else tell(verbs[i] + ' · ' + s.charge + ' / 3')
}
export function mission(i) {
  if (!stages[i]) return ''
  const s = stages[i]
  return s.charge === 3
    ? results[i] + ' ✓ · 空手站进金环可' + powers[i]
    : quests[i] + '　' + s.charge + '/3'
}
export function badges() {
  return Number(localStorage.getItem(key)) || 0
}
export function action(tell, limit) {
  const i = islandAt(hero.position.x, hero.position.z)
  if (held) {
    if (i < 6 && i >= 0 && onPad(i)) {
      if (i === held.i)
        return {
          label: verbs[i] + ' · ' + held.name,
          run: () => deliver(i, tell),
          canDrop: true,
        }
      return {
        label: '物品来自别岛',
        run: () => tell('带回原岛金环才能使用'),
        canDrop: true,
      }
    }
    return { label: '放下 · ' + held.name, run: drop }
  }
  if (stages[i]?.charge === 3 && onPad(i))
    return { label: powers[i], run: () => invoke(i, tell), power: true }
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
  rain = Math.max(0, rain - dt)
  petals.visible = rain > 0
  if (rain > 0) {
    const m = new T.Matrix4()
    for (let j = 0; j < 90; j++) {
      const [x, z] = local(
        1,
        Math.sin(37 * j) * 5 + 0.55 * Math.sin(t + j),
        Math.cos(29 * j) * 4,
      )
      m.makeRotationZ(t * 3 + j)
        .scale(new T.Vector3(0.5, 1, 0.26))
        .setPosition(
          x,
          ((rain * 3 + j * 0.68) % 8) - Math.max(0, 1 - rain) * 8,
          z,
        )
      petals.setMatrixAt(j, m)
    }
    petals.instanceMatrix.needsUpdate = true
    petals.frustumCulled = false
  }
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
    a.o.rotation.y = t * 0.73 + j
    a.o.position.y = 0.41 + (a.sleep ? 0.055 * Math.sin(t * 2 + j) : 0)
    a.g.children[1].visible = a.sleep
  }
  flash = Math.max(0, flash - dt)
  pulse.visible = flash > 0
  pulse.scale.setScalar(0.3 + 3 * (1 - flash))
  pulse.position.y = 0.11 + 1 - flash
}
