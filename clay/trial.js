// 造物试炼台: turns saved clay works into measurable, usable objects.
// The 3D bench lives on the main island; this module owns its panel, its
// animations and the local trial ledger.
import * as T from 'three'
import { scene } from './sky'
import { group, ball, cyl, ring } from './land'
import { solid } from './physics'
import { geometry } from './clay'
import { bake } from './paint'
import { annex, islands } from './terrain'
import {
  TRIAL_RULES,
  FLOAT_LINE,
  WIND_LINE,
  CONTACT_LINE,
  OFFSET_LINE,
  SLENDER_LINE,
} from './clay-stats'
import { note } from './sound'

export const trialSite = [-7.05, 0.9]
export const trialAnnex = [annex.x, annex.z]

const KEY = 'clay-trials-v1',
  TESTS = ['float', 'stable', 'wind'],
  LABELS = { float: '浮', stable: '稳', wind: '风' },
  TARGET_SPAN = 1.45,
  PEDESTAL_TOP = 0.445,
  TEST_MS = 2900,
  PLATFORM_TOP = 0.12

// The gap between the main island and the reward islet, and the angle that
// aligns a work's local X or Z axis with that gap.
const bridgeDistance = Math.hypot(annex.x, annex.z),
  bridgeDirX = annex.x / bridgeDistance,
  bridgeDirZ = annex.z / bridgeDistance,
  bridgeMid = (islands[6].r + bridgeDistance - annex.r) / 2,
  bridgeX = bridgeDirX * bridgeMid,
  bridgeZ = bridgeDirZ * bridgeMid,
  bridgeAngleX = Math.atan2(-bridgeDirZ, bridgeDirX),
  bridgeAngleZ = Math.atan2(bridgeDirX, bridgeDirZ)

const workMaterial = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.82,
})

function createWork(work) {
  const geo = bake(geometry(work.model), work.model)
  geo.computeBoundingBox()
  const size = geo.boundingBox.getSize(new T.Vector3())
  const scale = TARGET_SPAN / Math.max(size.x, size.y, size.z, 0.001)
  geo.center()
  const mesh = new T.Mesh(geo, workMaterial)
  mesh.scale.setScalar(scale)
  return { mesh, size, scale }
}

const pct = (v) => Math.round(Math.max(0, Math.min(1, v)) * 100) + '%'

function loadLedger() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (data && data.certificates && typeof data.certificates === 'object')
      return data
  } catch {}
  return { certificates: {} }
}

function createStage() {
  const root = group(scene, trialSite[0], 0, trialSite[1])
  const [sx, sz] = trialSite

  // Paving and a low, walkable-upon pedestal. The dais collision lets the
  // player jump up and watch their work from beside it.
  cyl(root, 0xffe8ce, 0, 0.018, 0, 2.28, 0.036, 2.28, 48)
  ring(root, 0xe9ad65, 0, 0.04, 0, 2.15, 0.04).rotation.x = Math.PI / 2
  ring(root, 0x529e9d, 0, 0.041, 0, 1.93, 0.026).rotation.x = Math.PI / 2
  cyl(root, 0x529e9d, 0, 0.18, 0, 0.96, 0.36, 1.08, 40)
  cyl(root, 0xe9ad65, 0, 0.38, 0, 1.13, 0.05, 1.13, 40)
  cyl(root, 0xfff6e1, 0, 0.425, 0, 1.05, 0.04, 1.05, 40)
  solid(sx, sz, 1.02, PEDESTAL_TOP)
  // Three seal posts: one per trial. They light up once any unmodified work
  // has passed that trial.
  const beacons = {}
  const colours = {
    float: [0x7fcfe8, 0x5a7480],
    stable: [0xe9ad65, 0x8c7a6b],
    wind: [0xc8bddd, 0x7b7489],
  }
  const angles = { float: -2.1, stable: 0, wind: 2.1 }
  for (const kind of TESTS) {
    const a = angles[kind],
      x = 1.95 * Math.sin(a),
      z = 1.95 * Math.cos(a)
    cyl(root, 0xfff6e1, x, 0.29, z, 0.12, 0.58, 0.16, 16)
    cyl(root, 0xc8bddd, x, 0.62, z, 0.17, 0.05, 0.17, 16)
    const orb = new T.Mesh(
      new T.SphereGeometry(1, 20, 14),
      new T.MeshBasicMaterial({ color: colours[kind][1] }),
    )
    orb.position.set(x, 0.76, z)
    orb.scale.setScalar(0.145)
    root.add(orb)
    const halo = ring(root, 0xfff3d0, x, 0.76, z, 0.2, 0.016)
    halo.visible = false
    beacons[kind] = { orb, halo, colours: colours[kind] }
    solid(sx + x, sz + z, 0.2, 0.7)
  }

  const workRoot = new T.Group()
  workRoot.position.set(0, PEDESTAL_TOP, 0)
  root.add(workRoot)
  let mesh = null,
    meshKey = '',
    height = 0

  const water = new T.Mesh(
    new T.CircleGeometry(1.04, 48),
    new T.MeshBasicMaterial({
      color: 0x74c6e0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  )
  water.rotation.x = -Math.PI / 2
  water.position.y = PEDESTAL_TOP + 0.012
  water.visible = false
  root.add(water)
  const ripple = new T.Mesh(
    new T.RingGeometry(0.78, 0.83, 48),
    new T.MeshBasicMaterial({
      color: 0xd9f7ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  ripple.rotation.x = -Math.PI / 2
  ripple.position.y = PEDESTAL_TOP + 0.016
  ripple.visible = false
  root.add(ripple)

  const weight = new T.Mesh(
    new T.SphereGeometry(1, 28, 18),
    new T.MeshStandardMaterial({ color: 0x928079, roughness: 0.92 }),
  )
  weight.scale.set(0.43, 0.31, 0.43)
  weight.visible = false
  root.add(weight)

  const wind = new T.Group()
  wind.visible = false
  root.add(wind)
  const streakMaterial = new T.MeshBasicMaterial({
    color: 0xfff8e7,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  })
  const streaks = []
  for (let i = 0; i < 9; i++) {
    const streak = new T.Mesh(
      new T.BoxGeometry(0.8 + Math.random() * 0.7, 0.018, 0.042),
      streakMaterial,
    )
    streak.position.set(0, 0.6 + Math.random() * 1.15, -0.85 + Math.random() * 1.7)
    streak.userData.offset = Math.random() * 3.8
    streak.userData.speed = 1.5 + Math.random() * 1.3
    streaks.push(streak)
    wind.add(streak)
  }

  const state = { kind: null, pass: false, elapsed: 0 }

  function clearMesh() {
    if (!mesh) return
    workRoot.remove(mesh)
    mesh.geometry.dispose()
    mesh = null
  }

  function build(work) {
    const key = work.id + ':' + work.time
    if (mesh && key === meshKey) return
    clearMesh()
    const built = createWork(work)
    mesh = built.mesh
    workRoot.add(mesh)
    meshKey = key
    height = built.size.y * built.scale
  }

  function resetPose() {
    workRoot.position.set(0, PEDESTAL_TOP + height / 2, 0)
    workRoot.rotation.set(0, 0, 0)
    workRoot.visible = true
  }

  function hideProps() {
    water.visible = ripple.visible = weight.visible = wind.visible = false
  }

  function preview(work) {
    build(work)
    state.kind = null
    state.elapsed = 0
    hideProps()
    resetPose()
    workRoot.rotation.y = 0.22
  }

  function play(work, kind, pass) {
    build(work)
    state.kind = kind
    state.pass = pass
    state.elapsed = 0
    hideProps()
    resetPose()
    if (kind === 'float') {
      water.visible = ripple.visible = true
      ripple.material.opacity = 0.4
    }
    if (kind === 'stable') {
      weight.visible = true
      weight.position.set(0, PEDESTAL_TOP + height + 2, 0)
    }
    if (kind === 'wind') wind.visible = true
  }

  const smooth = (v) => {
    const x = Math.max(0, Math.min(1, v))
    return x * x * (3 - 2 * x)
  }

  function update(dt) {
    if (!mesh) return
    if (!state.kind) {
      if (workRoot.visible) workRoot.rotation.y += dt * 0.32
      return
    }
    state.elapsed += dt
    const e = state.elapsed,
      baseY = PEDESTAL_TOP + height / 2
    if (state.kind === 'float') {
      if (state.pass) {
        workRoot.position.y =
          baseY + 0.18 + Math.sin(e * 2.6) * 0.035
        workRoot.rotation.z = Math.sin(e * 2.2) * 0.035
        workRoot.rotation.x = Math.cos(e * 1.8) * 0.028
        workRoot.rotation.y += dt * 0.4
      } else {
        const sink = smooth((e - 0.35) / 1.5) * 0.78
        workRoot.position.y = baseY + 0.06 - sink
        workRoot.rotation.x = Math.min(0.36, sink * 0.55)
        workRoot.rotation.y += dt * 0.25
      }
      const phase = (e * 0.55) % 1
      ripple.scale.setScalar(0.5 + phase * 0.55)
      ripple.material.opacity = (1 - phase) * 0.42
    } else if (state.kind === 'stable') {
      const rest = PEDESTAL_TOP + height + 0.31
      const fall = state.pass
        ? smooth((e - 0.35) / 0.85)
        : smooth((e - 0.35) / 1.85)
      weight.position.y = T.MathUtils.lerp(
        PEDESTAL_TOP + height + 2,
        state.pass ? rest : PEDESTAL_TOP + 0.31,
        fall,
      )
      if (state.pass) {
        workRoot.position.set(0, baseY, 0)
        workRoot.rotation.z = Math.sin(e * 16) * 0.012 * Math.exp(-Math.max(0, e - 1.2))
      } else {
        const tip = smooth((e - 0.9) / 0.9)
        workRoot.position.x = tip * 0.68
        workRoot.position.y = baseY - tip * 0.25
        workRoot.rotation.z = tip * 0.95
        workRoot.rotation.y = tip * 0.3
      }
    } else if (state.kind === 'wind') {
      if (state.pass) {
        const lift = smooth((e - 0.5) / 1.1)
        workRoot.position.y =
          baseY + lift * 0.78 + Math.sin(e * 3.4) * 0.024 * lift
        workRoot.rotation.y += dt * (0.35 + lift * 0.45)
        workRoot.rotation.z = Math.sin(e * 2.1) * 0.055 * lift
      } else {
        workRoot.position.y = baseY
        workRoot.rotation.z = Math.sin(e * 26) * 0.018 * Math.exp(-e * 0.7)
      }
      for (const streak of streaks)
        streak.position.x =
          ((streak.userData.offset + e * streak.userData.speed) % 3.8) - 1.9
    }
  }

  // The reward islet: a little two-tier stage opposite the trial court. A
  // certified floating work forms the only way across the cloud gap.
  const islet = group(scene, annex.x, 0, annex.z)
  cyl(islet, 0xfffaeb, 0, -0.16, 0, annex.r, 0.32)
  cyl(islet, 0xe9ad65, 0, -0.39, 0, annex.r - 0.08, 0.14)
  cyl(islet, 0xf5c3ba, 0, -1, 0, annex.r - 0.45, 1.12, annex.r - 0.08)
  cyl(islet, 0xf5c3ba, 0, -4.16, 0, 0.25, 5.2, annex.r - 0.45, 12)
  ring(islet, 0xefd4ac, 0, 0.008, 0, annex.r - 0.35, 0.038).rotation.x =
    Math.PI / 2
  ring(islet, 0xe9ad65, 0, 0.011, 0, annex.r - 0.7, 0.022).rotation.x =
    Math.PI / 2

  // A low dais is walked onto like a step; the small central plinth is the
  // star seat and its interaction point.
  cyl(islet, 0xfff6e1, 0, 0.06, 0, 1.05, 0.12, 1.05, 40)
  ring(islet, 0xe9ad65, 0, 0.128, 0, 0.92, 0.03).rotation.x = Math.PI / 2
  solid(annex.x, annex.z, 0.98, 0.12)
  cyl(islet, 0x529e9d, 0, 0.26, 0, 0.34, 0.28, 0.4, 24)
  solid(annex.x, annex.z, 0.35, 0.4)

  const star = new T.Mesh(
    new T.SphereGeometry(1, 24, 16),
    new T.MeshBasicMaterial({ color: 0x8c7b6d }),
  )
  star.position.set(0, 0.95, 0)
  star.scale.setScalar(0.2)
  islet.add(star)
  const starHalo = ring(islet, 0xfff3d0, 0, 0.95, 0, 0.32, 0.018)
  starHalo.visible = false

  const isletBeacons = {}
  const isletAngles = { float: -2.3, stable: 0, wind: 2.3 }
  for (const kind of TESTS) {
    const a = isletAngles[kind],
      x = 1.58 * Math.sin(a),
      z = 1.58 * Math.cos(a)
    cyl(islet, 0xfff6e1, x, 0.16, z, 0.14, 0.32, 0.16, 16)
    const orb = new T.Mesh(
      new T.SphereGeometry(1, 20, 14),
      new T.MeshBasicMaterial({ color: colours[kind][1] }),
    )
    orb.position.set(x, 0.42, z)
    orb.scale.setScalar(0.12)
    islet.add(orb)
    isletBeacons[kind] = { orb, colours: colours[kind] }
  }

  for (const [x, z, colour, h] of [
    [-1.78, 0.78, 0x9ccfbe, 0.92],
    [0.92, 1.72, 0x529e9d, 1.05],
    [-0.92, -1.78, 0x9ccfbe, 0.84],
  ]) {
    cyl(islet, 0x976b66, x, 0.18, z, 0.045, 0.36, 0.025, 9)
    ball(islet, colour, x, h, z, 0.3, 0.36, 0.3)
    solid(annex.x + x, annex.z + z, 0.18, h)
  }

  // Bridge seat at the cloud gap. Only one deployed work is active at a time.
  const platformRoot = group(scene, bridgeX, 0, bridgeZ)
  const bridgeCollider = solid(bridgeX, bridgeZ, 1, -100, 1, 0)
  let bridgeKey = ''
  function clearPlatform() {
    for (const child of [...platformRoot.children]) {
      platformRoot.remove(child)
      child.geometry?.dispose()
    }
  }
  function setBridge(work) {
    if (!work) {
      clearPlatform()
      bridgeKey = ''
      bridgeCollider.top = -100
      return
    }
    const key = work.id + ':' + work.time
    if (key === bridgeKey) return
    clearPlatform()
    try {
      const built = createWork(work),
        sx = built.size.x * built.scale,
        sy = built.size.y * built.scale,
        sz = built.size.z * built.scale
      const angle = sx >= sz ? bridgeAngleX : bridgeAngleZ
      built.mesh.rotation.y = angle
      built.mesh.position.y = PLATFORM_TOP - sy / 2
      platformRoot.add(built.mesh)
      bridgeCollider.r = sx / 2
      bridgeCollider.depth = sz / 2
      bridgeCollider.c = Math.cos(angle)
      bridgeCollider.s = Math.sin(angle)
      bridgeCollider.bound = Math.hypot(bridgeCollider.r, bridgeCollider.depth)
      bridgeCollider.top = PLATFORM_TOP
      bridgeKey = key
    } catch (error) {
      console.error(error)
      bridgeCollider.top = -100
      bridgeKey = ''
    }
  }

  let mastered = false
  function setSeals(active) {
    for (const kind of TESTS) {
      const b = beacons[kind],
        on = !!active[kind]
      b.orb.material.color.setHex(on ? b.colours[0] : b.colours[1])
      b.halo.visible = on
      const ib = isletBeacons[kind]
      ib.orb.material.color.setHex(on ? ib.colours[0] : ib.colours[1])
    }
    const complete = TESTS.every((kind) => active[kind])
    star.material.color.setHex(
      complete ? (mastered ? 0xffffff : 0xfff3af) : 0x8c7b6d,
    )
    starHalo.visible = complete
  }

  function setMaster(value) {
    mastered = !!value
  }

  return { preview, play, update, setSeals, setMaster, setBridge, root }
}

export function setupTrial({ studio, $, panel, dialog, tell }) {
  let ledger = loadLedger(),
    busy = false,
    timer = null,
    result = null,
    known = [],
    stage
  try {
    stage = createStage()
  } catch (error) {
    console.error(error)
  }

  const persist = () => localStorage.setItem(KEY, JSON.stringify(ledger))
  const sealsFor = (work) => {
    const record = ledger.certificates[work.id]
    return record && record.time === work.time && record.passed
      ? record.passed
      : {}
  }
  const isCertified = (work, kind) => !!sealsFor(work)[kind]
  function award(work, kind) {
    let record = ledger.certificates[work.id]
    if (!record || record.time !== work.time)
      record = ledger.certificates[work.id] = { time: work.time, passed: {} }
    if (record.passed[kind]) return false
    record.passed[kind] = true
    persist()
    return true
  }
  function stale(work) {
    const record = ledger.certificates[work.id]
    return !!record && record.time !== work.time
  }

  function activeSeals(works) {
    const active = {}
    for (const work of works)
      for (const kind of TESTS) if (isCertified(work, kind)) active[kind] = true
    return active
  }

  function syncBridge(works) {
    const deployed = ledger.deployed?.float
    const work = deployed
      ? works.find(
          (w) =>
            w.id === deployed.id &&
            w.time === deployed.time &&
            isCertified(w, 'float'),
        )
      : null
    if (work) stage?.setBridge(work)
    else {
      stage?.setBridge(null)
      if (deployed) {
        delete ledger.deployed.float
        persist()
      }
    }
  }

  async function refreshSeals() {
    known = await studio.works.list()
    stage?.setSeals(activeSeals(known))
    stage?.setMaster(!!ledger.master)
    syncBridge(known)
  }
  refreshSeals().catch(() => {})
  window.addEventListener('clay-work-saved', () =>
    refreshSeals().catch(() => {}),
  )

  function resultText(work, kind) {
    if (!result) return ''
    const first = result.first,
      pass = result.pass
    if (pass)
      return first
        ? '试炼通过！首次盖印已记在这件作品上。'
        : '试炼通过，印记仍然有效。'
    return '还差一点：' + TRIAL_RULES[kind].hint
  }

  function renderCard(work, stats) {
    dialog('造物试炼台', '<div id="trialCard"></div>')
    const heading = $('#panel h2')
    if (heading) heading.textContent = '造物试炼台 · ' + work.name
    const card = $('#trialCard')
    if (!card) return

    const intro = document.createElement('p')
    intro.className = 'sub'
    intro.textContent =
      '试炼按形状换算并缩放到同一尺寸：碗、圈、空壳会浮；平底宽座能承重；薄而迎风的面能乘风。修改作品后需要重新试炼。'
    card.append(intro)

    if (!stats) {
      const empty = document.createElement('p')
      empty.textContent = '这件作品是空的，还测不出形状。先回陶轮添一点泥吧。'
      card.append(empty)
    } else {
      const marks = document.createElement('div')
      marks.className = 'trial-metrics'
      const metrics = {
        float: `浮力 ${stats.buoyancy.toFixed(2)}× · 合格线 ${FLOAT_LINE}×`,
        stable: `接地 ${pct(stats.contactRatio)}（≥${pct(CONTACT_LINE)}）· 重心偏移 ${pct(stats.offset)}（≤${pct(OFFSET_LINE)}）· 高宽比 ${stats.slender.toFixed(2)}（≤${SLENDER_LINE}）`,
        wind: `受风 ${stats.wind.toFixed(2)}× · 合格线 ${WIND_LINE.toFixed(1)}×`,
      }
      for (const kind of TESTS) {
        const row = document.createElement('div')
        row.className = 'trial-metric'
        const badge = document.createElement('b')
        badge.className = 'trial-badge ' + (stats.pass[kind] ? 'ok' : 'no')
        badge.textContent = stats.pass[kind] ? '合格' : '未达标'
        const text = document.createElement('span')
        text.textContent = metrics[kind]
        const seal = document.createElement('em')
        seal.className = 'trial-seal ' + (isCertified(work, kind) ? 'on' : '')
        seal.textContent = isCertified(work, kind) ? '已盖印' : ''
        row.append(text, badge, seal)
        marks.append(row)
      }
      card.append(marks)

      const staleLine = stale(work) ? '作品已修改，旧试炼印记已失效，请重新试炼。' : ''
      const resultLine = resultText(work, result?.kind)
      const noteLine = document.createElement('p')
      noteLine.className =
        'trial-note ' + (result ? (result.pass ? 'good' : 'bad') : '')
      noteLine.textContent = resultLine || staleLine
      if (noteLine.textContent) card.append(noteLine)

      const actions = document.createElement('div')
      actions.className = 'row trial-actions'
      for (const kind of TESTS) {
        const button = document.createElement('button')
        button.className = stats.pass[kind] ? 'main' : ''
        button.textContent =
          TRIAL_RULES[kind].verb + (isCertified(work, kind) ? ' ✓' : '')
        button.onclick = () => run(work, stats, kind)
        actions.append(button)
      }
      card.append(actions)

      const hint = document.createElement('p')
      hint.className = 'sub'
      const failed = TESTS.filter((kind) => !stats.pass[kind])
      hint.textContent = failed.length
        ? failed.map((kind) => TRIAL_RULES[kind].hint).join(' ')
        : '三项都达标了，可以分别试炼，盖上三枚印记。'
      card.append(hint)

      if (isCertified(work, 'float')) {
        const deployed = ledger.deployed?.float
        const active =
          deployed && deployed.id === work.id && deployed.time === work.time
        const row = document.createElement('div')
        row.className = 'row'
        const button = document.createElement('button')
        button.id = 'trialDeploy'
        button.className = active ? '' : 'main'
        button.disabled = active
        button.textContent = active
          ? '已架为云舟 ✓'
          : '架为云舟 → 试炼小岛'
        button.onclick = () => {
          deployFloat(work)
          if (panel.open) panel.close()
        }
        const label = document.createElement('span')
        label.className = 'sub trial-deploy-note'
        label.textContent =
          '浮力合格的作品可以架在试炼湾，走过去就能登上西边的试炼小岛。'
        row.append(button, label)
        card.append(row)
      }
    }

    const back = document.createElement('button')
    back.id = 'trialBack'
    back.textContent = '换一件作品'
    back.onclick = () => {
      result = null
      showList()
    }
    const row = document.createElement('div')
    row.className = 'row'
    row.append(back)
    card.append(row)
  }

  async function show(work, focus = true) {
    let stats = null
    try {
      stats = await studio.works.stats(work)
    } catch (error) {
      console.error(error)
    }
    if (focus) {
      try {
        stage?.preview(work)
      } catch (error) {
        console.error(error)
      }
      result = null
    }
    renderCard(work, stats)
  }

  async function showList() {
    const works = await studio.works.list()
    known = works
    if (!works.length) {
      dialog(
        '造物试炼台',
        '<p>还没有作品可以试炼。</p><p class="sub">先到右边的陶轮工坊捏一件作品并保存，这里会按形状测出它的浮力、承重和御风能力。</p>',
      )
      return
    }
    stage?.setSeals(activeSeals(works))
    stage?.setMaster(!!ledger.master)
    syncBridge(works)
    dialog(
      '造物试炼台',
      '<p class="sub">选择一件作品放进试炼台。试炼看的是形状：能浮的碗、能承重的平底、能乘风的薄面各有各的用处。</p><div id="trialList" class="trial-list"></div>',
    )
    const list = $('#trialList')
    for (const work of works) {
      const button = document.createElement('button')
      button.className = 'trial-item'
      const name = document.createElement('span')
      name.textContent = '「' + work.name + '」'
      button.append(name)
      const marks = document.createElement('span')
      marks.className = 'trial-seals'
      for (const kind of TESTS) {
        const mark = document.createElement('i')
        mark.className = 'seal ' + (isCertified(work, kind) ? 'on' : '')
        mark.textContent = LABELS[kind]
        mark.title = TRIAL_RULES[kind].title
        marks.append(mark)
      }
      button.append(marks)
      button.onclick = () => {
        result = null
        show(work)
      }
      list.append(button)
    }
  }

  function run(work, stats, kind) {
    if (busy || !stage) return
    busy = true
    result = null
    panel.close()
    tell('试炼中 · ' + TRIAL_RULES[kind].title)
    try {
      stage.play(work, kind, !!stats.pass[kind])
    } catch (error) {
      console.error(error)
    }
    const key = work.id + ':' + work.time
    timer = setTimeout(async () => {
      timer = null
      busy = false
      const pass = !!stats.pass[kind]
      const first = pass ? award(work, kind) : false
      result = { kind, pass, first }
      if (pass) {
        note(2)
        note(5, 0.12)
        note(7, 0.26)
      } else note(1)
      refreshSeals().catch(() => {})
      if (panel.open) {
        tell(
          pass
            ? '试炼通过' + (first ? ' · 已盖印' : '')
            : '这次未达标：' + TRIAL_RULES[kind].hint,
        )
        return
      }
      // If the player has already opened another dialog, don't replace it.
      const current = await studio.works.list()
      if (!current.some((w) => w.id === work.id && w.time === work.time)) {
        tell('试炼结束')
        return
      }
      if (!panel.open) show(work, false)
    }, TEST_MS)
  }

  function deployFloat(work) {
    if (!isCertified(work, 'float')) {
      tell('先通过浮舟试炼，才能把作品架成云舟')
      return false
    }
    ledger.deployed = { ...ledger.deployed, float: { id: work.id, time: work.time } }
    persist()
    stage?.setBridge(work)
    note(4)
    note(6, 0.14)
    tell('云舟已架在试炼湾，去西边的试炼小岛看看吧')
    return true
  }

  async function reward() {
    const works = await studio.works.list()
    known = works
    const active = activeSeals(works)
    stage?.setSeals(active)
    const missing = TESTS.filter((kind) => !active[kind])
    const lit =
      TESTS.filter((kind) => active[kind])
        .map((kind) => LABELS[kind])
        .join('、') || '无'
    if (missing.length) {
      dialog(
        '试炼星台',
        `<p>星台安静地亮着三枚空印。</p><p>当前已点亮：${lit}。还缺：${missing.map((kind) => TRIAL_RULES[kind].title).join('、')}。</p><p class="sub">回到主岛的造物试炼台，把浮、稳、风三枚印记都盖上，再来点亮星台。</p>`,
      )
      return
    }
    if (ledger.master) {
      dialog(
        '试炼星台',
        '<p>「造物师」的星辉已经在塔顶长明。</p><p class="sub">你的云舟会一直架在试炼湾，作品和印记都留在这台设备上。</p>',
      )
      return
    }
    ledger.master = { time: Date.now() }
    persist()
    stage?.setMaster(true)
    stage?.setSeals(active)
    const stock = studio.grant ? studio.grant(3) : null
    note(2)
    note(5, 0.12)
    note(7, 0.26)
    dialog(
      '试炼星台',
      `<p>三枚印记在星台上共鸣，亮起「造物师」的光芒。</p><p>获得 3 块黏土${stock !== null ? '，现在共有 ' + stock + ' 块' : ''}。</p><p class="sub">这座星台只认亲手捏出来的形状：你的云舟渡过了湾，你的作品通过了试炼。</p>`,
    )
  }

  function open() {
    if (busy) {
      tell('试炼还在进行，先看看作品的变化吧')
      return
    }
    showList().catch((error) => {
      console.error(error)
      tell('作品还没有准备好')
    })
  }

  return {
    open,
    reward,
    update(dt) {
      stage?.update(dt)
    },
    get busy() {
      return busy
    },
    get site() {
      return trialSite
    },
  }
}
