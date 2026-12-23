import './style.css'
import { setupConnection } from './connection'
import { currentGarden, nextGarden } from './palette'
import { step, solids, contact } from './physics'
import { magic, action, drop, physics, tap } from './magic'
import * as T from 'three'
import { scene, cam, renderer, atmosphere, cycle } from './sky'
import { names, spans, islands, islandAt, annex } from './terrain'
import { hero, body, feet, arms, shadowFoot, breeze, cabinet } from './land'
import { animateFish } from './whale'
import { note, sound, mute, tone } from './sound'
import { setupStudio } from './studio'
import { setupTrial, trialSite, trialAnnex } from './trial'
import { loadCourts, frameCourts } from './courts'
import { courtLocation, courtPlan } from './court-paths'
import { setupDiorama } from './diorama'
import { setupDianjing, dianjingSite } from './dianjing'
const $ = (s) => document.querySelector(s),
  panel = $('#panel'),
  canvas = renderer.domElement
let hintUntil = 0
function tell(text) {
  $('#hint').textContent = text
  hintUntil = performance.now() + 3200
}
function dialog(title, html) {
  panel.className = ''
  panel.innerHTML =
    '<button class="close" aria-label="关闭">×</button><h2>' +
    title +
    '</h2>' +
    html
  panel.querySelector('.close').onclick = () => panel.close()
  if (!panel.open) panel.showModal()
  clear()
}
const openConnection = setupConnection($, clear)
const studio = setupStudio({
  $,
  panel,
  dialog,
  tell,
  cabinet,
  note,
  openConnection,
})
const trial = setupTrial({ studio, $, panel, dialog, tell })
setupDiorama()
loadCourts()
let dianjing
const sites = [
  ['大肥鱼', 0, -1.32, 2.46, studio.chat],
  ['无限黏土', -3.45, 1.12, 1.91, studio.dig],
  ['陶轮工坊', 3.45, 1.12, 1.92, studio.work],
  ['陈列柜', 3.5, -3.5, 3.42, studio.gallery],
  ['鲸尾小屋', -3.35, -3.6, 5.23, studio.home],
  ['造物试炼台', trialSite[0], trialSite[1], 1.55, trial.open],
  ['试炼星台', trialAnnex[0], trialAnnex[1], 1.45, trial.reward],
  ['点睛台', dianjingSite[0], dianjingSite[1], 2.0, () => dianjing.open()],
]
const p = hero.position,
  vel = new T.Vector3(),
  keys = new Set(),
  stick = new T.Vector2(),
  target = new T.Vector3()
let yaw = 0,
  pitch = 0.36,
  radius = 9.35,
  option,
  ground = true,
  respawn = 0,
  joystick,
  drag,
  nearest,
  t = 0
const clamp = T.MathUtils.clamp
function reset() {
  p.set(0, 3.5, 2.52)
  ground = false
  vel.setScalar(0)
  yaw = 0
  pitch = 0.36
  radius = 9.35
  hero.rotation.y = Math.PI
}
function back() {
  if (!respawn) {
    respawn = 0.0001
    note(1)
  }
}
function jump() {
  if (ground && !respawn) {
    vel.y = 5.8
    ground = false
    note(3)
  }
}
function use(site) {
  if (!site || panel.open || respawn) return
  if (Math.hypot(site[1] - p.x, site[2] - p.z) > 4.1) {
    tell('再靠近一点，就能互动了')
    return
  }
  sound()
  note(2)
  site[4]()
}
for (const s of sites) {
  const tag = document.createElement('button')
  tag.textContent = s[0]
  tag.onclick = () => use(s)
  $('#tags').append(tag)
  s.push(tag)
}
function clear() {
  fingers.clear()
  keys.clear()
  stick.set(0, 0)
  drag = null
  joystick = null
  $('#stick i').style.transform = ''
}
addEventListener('blur', clear)
addEventListener('keydown', (e) => {
  if (panel.open || $('#connection').open) return
  if (!e.repeat) {
    sound()
    if (e.code === 'Space') {
      e.preventDefault()
      jump()
    }
    if (e.code === 'KeyE') interact()
    if (e.code === 'KeyQ') drop()
    if (e.code === 'KeyR') back()
    if (e.code === 'KeyM') map()
  }
  keys.add(e.code)
})
addEventListener('keyup', (e) => keys.delete(e.code))
let start,
  overview = 0,
  boost = 0,
  magicTaps = 0
dianjing = setupDianjing({
  $,
  panel,
  dialog,
  tell,
  grantSprint(seconds) {
    if (boost > 0) return false
    boost = Math.min(4, Math.max(0, seconds))
    return true
  },
})
const fingers = new Map()
function gap() {
  const [a, b] = fingers.values()
  return Math.hypot(a.x - b.x, a.y - b.y)
}
canvas.onpointerdown = (e) => {
  sound()
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId, e)
  if (fingers.size > 1) {
    drag = start = null
    return
  }
  drag = start = e
}
canvas.onpointermove = (e) => {
  if (!fingers.has(e.pointerId)) return
  if (fingers.size === 2) {
    const old = gap()
    fingers.set(e.pointerId, e)
    radius = clamp((radius * old) / Math.max(1, gap()), 3.1, 16)
    return
  }
  fingers.set(e.pointerId, e)
  if (drag?.pointerId !== e.pointerId) return
  if (start && Math.hypot(e.x - start.x, e.y - start.y) > 7) start = null
  yaw -= (e.x - drag.x) * 0.006
  pitch = clamp(pitch + (e.y - drag.y) * 0.005, 0.035, 1.28)
  drag = e
}
canvas.onpointerup = (e) => {
  fingers.delete(e.pointerId)
  if (e.pointerId !== drag?.pointerId) return
  if (start && !respawn) {
    if (!dianjing.tap(e)) {
      magicTaps++
      tap(e, tell)
    }
  }
  drag = start = null
}
canvas.onpointercancel = (e) => {
  fingers.delete(e.pointerId)
  drag = start = null
}
canvas.onwheel = (e) => (radius = clamp(radius + e.deltaY * 0.009, 3.1, 16))
function interact() {
  if (respawn || panel.open) return
  sound()
  const current = action(
    tell,
    nearest ? Math.hypot(p.x - nearest[1], p.z - nearest[2]) : Infinity,
  )
  if (current) current.run()
  else if (nearest) use(nearest)
  else map()
}
$('#act').onclick = interact
$('#jump').onpointerdown = jump
const pad = $('#stick')
pad.onpointerdown = (e) => {
  sound()
  joystick = e.pointerId
  pad.setPointerCapture(joystick)
  pad.onpointermove(e)
}
pad.onpointermove = (e) => {
  if (e.pointerId !== joystick) return
  const r = pad.getBoundingClientRect()
  stick
    .set(e.x - r.left - 44, e.y - r.top - 44)
    .divideScalar(30)
    .clampLength(0, 1)
  $('#stick i').style.transform =
    'translate(' + stick.x * 30 + 'px,' + stick.y * 30 + 'px)'
}
pad.onpointerup = pad.onpointercancel = () => {
  joystick = null
  stick.set(0, 0)
  $('#stick i').style.transform = ''
}
$('#audio').onclick = () => ($('#audio').textContent = mute() ? '静音' : '声音')
function showFinish(name) {
  const button = $('#garden')
  button.textContent = name
  button.style.setProperty(
    '--swatch',
    { 青瓷: '#477774', 杏汀: '#b56850', 松岚: '#435747' }[name],
  )
}
showFinish(currentGarden())
$('#garden').onclick = () => showFinish(nextGarden())
$('#light').onclick = () => {
  const i = cycle()
  tone(i === 2)
  document.body.classList.toggle('night', i === 2)
  $('#light').textContent = ['晨曦', '黄昏', '蓝夜'][i]
}
$('#map').onclick = map
function map() {
  const scale = 3.1
  const X = (x) => 180 + x * scale,
    Y = (z) => 165 + z * scale
  dialog(
    '七岛航图',
    `<svg viewBox="0 0 360 330" width="100%">${courtPlan(X, Y, scale)}${spans.map(({ p, j }) => `<line x1="${X(p.x)}" y1="${Y(p.z)}" x2="${X(islands[j].x)}" y2="${Y(islands[j].z)}" stroke="#c3ae98" stroke-width="2"/>`).join('')}<line x1="${X(0)}" y1="${Y(0)}" x2="${X(annex.x)}" y2="${Y(annex.z)}" stroke="#c3ae98" stroke-width="2" stroke-dasharray="4 4"/>${islands.map(({ x, z, r }, i) => `<circle cx="${X(x)}" cy="${Y(z)}" r="${r * scale}" fill="#a2b7ae"/><text x="${X(x)}" y="${Y(z) + 5}" text-anchor="middle">${names[i]}</text>`).join('')}<circle cx="${X(annex.x)}" cy="${Y(annex.z)}" r="${annex.r * scale}" fill="#cfe7dd"/><text x="${X(annex.x)}" y="${Y(annex.z) + 20}" text-anchor="end" font-size="10">试炼小岛</text><circle cx="${X(p.x)}" cy="${Y(p.z)}" r="5" fill="#d05e51"/></svg>红点是你 · 杏色为高廊 · 虚线通往试炼小岛 <button id="return">回主岛</button>`,
  )
  $('#return').onclick = () => {
    panel.close()
    back()
  }
}
function move(dt) {
  if (respawn) {
    respawn += dt
    if (respawn >= 0.45 && respawn - dt < 0.45) reset()
    if (respawn > 1.21) respawn = 0
  }
  const axis = (a, b) => Number(keys.has(a) || keys.has(b))
  const input = new T.Vector3(
    stick.x + axis('KeyD', 'ArrowRight') - axis('KeyA', 'ArrowLeft'),
    0,
    stick.y + axis('KeyS', 'ArrowDown') - axis('KeyW', 'ArrowUp'),
  ).clampLength(0, 1)
  input
    .applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
    .multiplyScalar(boost > 0 ? 9 : keys.has('ShiftLeft') ? 8 : 4.75)
  boost = Math.max(0, boost - dt)
  if (respawn) input.setScalar(0)
  input.y = vel.y
  vel.lerp(input, 1 - Math.exp(-dt * 13))
  ground = step(p, vel, dt, 0.34)
  physics(dt)
  if (p.y < -3) back()
  const speed = Math.min(1, Math.hypot(vel.x, vel.z) / 4.75)
  if (speed > 0.04) {
    const delta = Math.atan2(vel.x, vel.z) - hero.rotation.y
    hero.rotation.y +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 16))
  }
  body.position.y = ground ? Math.abs(Math.sin(t * 11)) * 0.086 * speed : 0.025
  feet.forEach((o, i) => {
    o.position.z = (1 - i * 2) * Math.sin(t * 11) * 0.19 * speed
    arms[i].rotation.x = ground ? o.position.z * 3 : -1.6
  })
  shadowFoot.visible = ground
}
function resize() {
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      1.65,
      Math.sqrt(2200000 / innerWidth / innerHeight),
    ),
  )
  renderer.setSize(innerWidth, innerHeight)
}
resize()
addEventListener('resize', resize)
reset()
p.y = 0
ground = true
// Lift the orbit above solid roofs when they cross the sight line.
let last,
  lift = 0,
  floorHeight = 0
function cameraHeight(dt) {
  const ray = cam.position.clone().sub(target)
  let extra = 0
  const point = target.clone()
  for (const b of solids) {
    if (b.top <= target.y || b.kind) continue
    const f = clamp(
      ((b.x - target.x) * ray.x + (b.z - target.z) * ray.z) /
        (ray.x ** 2 + ray.z ** 2),
      0.06,
      1,
    )
    point.copy(target).addScaledVector(ray, f)
    if (contact(point, b, 0.19))
      extra = Math.max(extra, (b.top + 0.3 - target.y) / f - ray.y)
  }
  lift = T.MathUtils.damp(lift, Math.min(extra, 24), extra > lift ? 18 : 6, dt)
  cam.position.y += lift
}
function frame(ms) {
  const dt = Math.min(0.08, (ms - (last ?? ms)) / 1000)
  last = ms
  t += dt
  if (!panel.open && !$('#connection').open)
    for (let d = dt; d > 0; d -= 0.013) move(Math.min(0.013, d))
  // Frame tall landmarks on approach and return to follow mode facing home.
  const distance = Math.hypot(p.x, p.z)
  const alignment =
    -(p.x * Math.sin(yaw) + p.z * Math.cos(yaw)) / Math.max(distance, 1)
  const far =
    T.MathUtils.smoothstep(distance, 13, 21) *
    T.MathUtils.smoothstep(alignment, -0.12, 0.64)
  overview = T.MathUtils.damp(
    overview,
    Math.max(
      far * (p.x > 12 && p.z > 3 ? 1.56 : 1.07),
      (1 - T.MathUtils.smoothstep(distance, 4, 12)) *
        0.96 *
        T.MathUtils.smoothstep(Math.cos(yaw), 0, 1),
    ) *
      (1 - T.MathUtils.smoothstep(p.y, 1.8, 5.8)),
    4,
    dt,
  )
  const zoom = T.MathUtils.smoothstep(radius, 3.1, 9.35)
  const wide = overview * zoom
  cam.fov = 50 + wide * 6
  cam.updateProjectionMatrix()
  const angle = Math.max(0.035, pitch - 0.117 * wide)
  const dist =
      radius *
      (1 + 0.51 * overview) *
      Math.max(1, Math.min(1.6, 0.92 / cam.aspect)),
    h = dist * Math.cos(angle)
  target.copy(p)
  floorHeight = ground ? T.MathUtils.damp(floorHeight, p.y, 16, dt) : p.y
  target.y = Math.max(-2, floorHeight) + 1.48 + 1.51 * wide
  frameCourts(p, yaw, h)
  cam.position
    .set(Math.sin(yaw) * h, dist * Math.sin(angle), Math.cos(yaw) * h)
    .add(target)
  cameraHeight(dt)
  cam.lookAt(target)
  cam.updateMatrixWorld()
  $('#veil').style.opacity = Math.max(
    0,
    1 - t * 1.6,
    respawn ? Math.min(1, respawn / 0.42, (1.21 - respawn) / 0.71) : 0,
  )
  nearest = null
  let min = 4.1
  for (const site of sites) {
    const [, x, z, y, , tag] = site,
      d = Math.hypot(p.x - x, p.z - z)
    const v = new T.Vector3(x, y, z).project(cam)
    tag.hidden =
      d > 4.6 || v.z > 1 || Math.abs(v.x) > 1.24 || Math.abs(v.y) > 0.78
    if (!tag.hidden) {
      tag.style.left = clamp((1 + v.x) * 50, 11, 89) + 'vw'
      tag.style.top = (1 - v.y) * 50 + 'vh'
    }
    if (d < min) {
      nearest = site
      min = d
    }
  }
  magic(t, dt, yaw)
  trial.update(dt)
  dianjing.update(dt, t)
  option = action(tell, min)
  $('#act').textContent =
    (matchMedia('(pointer: coarse)').matches ? '' : 'E　') +
    (option?.label || nearest?.[0] || '查看航图')
  const atTrialIsle = Math.hypot(p.x - annex.x, p.z - annex.z) <= annex.r
  $('#location').textContent =
    (courtLocation(p) ||
      (atTrialIsle ? '试炼小岛' : names[islandAt(p.x, p.z)] || '云桥')) +
    '　/　黏土 × ' +
    studio.stock() +
    (boost > 0 ? ' · 疾跑 ' + Math.ceil(boost) + 's' : '')
  if (ms > hintUntil) $('#hint').textContent = ''
  breeze(t)
  animateFish(t, hero)
  const chatting = panel.open && $('#chat')
  hero.visible = !chatting
  if (chatting) {
    const close = innerWidth < 700
    cam.position.set(0, 1.05, 1.67)
    cam.lookAt(0, close ? 1.18 : 1.12, -1.32)
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      close ? 0 : innerWidth * 0.205,
      close ? -innerHeight * 0.18 : 0,
      innerWidth,
      innerHeight,
    )
  } else if (cam.view?.enabled) cam.clearViewOffset()
  atmosphere(t, dt, p)
  if (!panel.open || !panel.classList.contains('studio'))
    renderer.render(scene, cam)
  requestAnimationFrame(frame)
}
tell('轻点物品拾取，沿两侧石阶登上高廊')
if (new URLSearchParams(location.search).has('debug'))
  window.__clay = {
    position: p,
    sites,
    trial,
    studio,
    renderer,
    dianjing,
    camera: cam,
    getBoost: () => boost,
    magicTapCount: () => magicTaps,
    _setBoostForTest: (value) => (boost = Math.max(0, Number(value) || 0)),
  }
requestAnimationFrame(frame)
