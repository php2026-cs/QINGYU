// 点睛台：把玩家的平面画灵安全地带进主岛。
// 本模块拥有自己的 IndexedDB、localStorage、场景对象、UI 与规则解释器，
// 只通过 main.js 的少量接线接触现有游戏。
import * as T from 'three'
import './dianjing.css'
import { scene, cam } from './sky'
import { group, box, ball, cyl, ring, hero } from './land'
import { solid } from './physics'
import { note, sound } from './sound'
import {
  LIMITS,
  coverageLabel,
  summarizeSpell,
  validateEnvelope,
  validateIdentity,
  validateRequest,
  validateSpell,
  localTemplate,
  lengthOf,
} from './dianjing-spell'
import { createRuntime } from './dianjing-runtime'
import {
  decodeImageFile,
  initialCutout,
  strokeBrush,
  buildCutoutAsset,
  loadCutoutCanvas,
} from './dianjing-image'

export const dianjingSite = [7.9, 2.4]

const DB_NAME = 'clay-dianjing-v1',
  DB_STORE = 'spirits',
  DB_VERSION = 1,
  ACTIVE_KEY = 'clay-dianjing-active-v1',
  BLESS_KEY = 'clay-dianjing-bless-v1',
  DAIS_TOP = 0.12,
  BASE_LIFT = 0.1,
  MAX_IMAGE_H = 1.35,
  MAX_IMAGE_W = 1.9,
  MAX_PARTICLES = 48,
  [SX, SZ] = dianjingSite,
  SITE_YAW = Math.atan2(-SX, -SZ),
  TAU = Math.PI * 2,
  UP = new T.Vector3(0, 1, 0),
  clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

// ---------------------------------------------------------------------------
// 独立存储：绝不触碰 clay-isles-v1 / clay-trials-v1。

function readActiveId() {
  try {
    return localStorage.getItem(ACTIVE_KEY) || ''
  } catch {
    return ''
  }
}

function writeActiveId(id) {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id)
    else localStorage.removeItem(ACTIVE_KEY)
  } catch {}
}

function readBless() {
  try {
    const value = JSON.parse(localStorage.getItem(BLESS_KEY) || '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    const clean = {}
    for (const [id, until] of Object.entries(value))
      if (typeof until === 'number' && Number.isFinite(until)) clean[id] = until
    return clean
  } catch {
    return {}
  }
}

function writeBless(map) {
  try {
    localStorage.setItem(BLESS_KEY, JSON.stringify(map))
  } catch {}
}

let dbPromise
function database() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB 不可用'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(DB_STORE))
        db.createObjectStore(DB_STORE, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('画灵匣打不开'))
    request.onblocked = () => reject(new Error('画灵匣被另一个页面占用'))
  })
  return dbPromise
}

async function dbAll() {
  const db = await database()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readonly'),
      request = tx.objectStore(DB_STORE).getAll()
    request.onsuccess = () => resolve(request.result || [])
    request.onerror = () => reject(request.error)
  })
}

async function dbPut(record) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error || new Error('保存中断'))
    tx.objectStore(DB_STORE).put(record)
  })
}

async function dbDelete(id) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error || new Error('删除中断'))
    tx.objectStore(DB_STORE).delete(id)
  })
}

export function setupDianjing({ $, panel, dialog, tell, grantSprint }) {
  let ui = null,
    records = [],
    active = null,
    machine = null,
    activeId = readActiveId(),
    blessUntil = readBless(),
    gameTime = 0,
    updateCount = 0,
    manifestSeq = 0,
    eventLog = [],
    bubble = null

  const debugLog = (entry) => {
    eventLog.push({ at: +gameTime.toFixed(3), ...entry })
    if (eventLog.length > 80) eventLog.splice(0, eventLog.length - 80)
  }

  // -------------------------------------------------------------------------
  // 视觉：点睛台是静态小场景；画灵本体是新 Three 对象，可完整回收。

  const stage = group(scene, SX, 0, SZ)
  stage.rotation.y = SITE_YAW
  cyl(stage, 0xffe8ce, 0, 0.018, 0, 1.18, 0.036, 1.18, 48)
  ring(stage, 0xe9ad65, 0, 0.046, 0, 1.08, 0.035).rotation.x = Math.PI / 2
  cyl(stage, 0x529e9d, 0, 0.06, 0, 0.88, 0.12, 0.98, 40)
  ring(stage, 0xfff3d0, 0, 0.122, 0, 0.9, 0.022).rotation.x = Math.PI / 2
  solid(SX, SZ, 0.94, DAIS_TOP)
  for (const side of [-1, 1]) {
    const lx = side * 0.67,
      lz = -0.5
    cyl(stage, 0x529e9d, lx, 1.08, lz, 0.045, 2.16, 0.055, 10)
    ball(stage, 0xe9ad65, lx, 2.2, lz, 0.075)
    const wx = SX + lx * Math.cos(SITE_YAW) + lz * Math.sin(SITE_YAW),
      wz = SZ - lx * Math.sin(SITE_YAW) + lz * Math.cos(SITE_YAW)
    solid(wx, wz, 0.07, 2.2)
  }
  box(stage, 0xe9ad65, 0, 2.2, -0.5, 1.42, 0.075, 0.075)
  box(stage, 0xfff6e1, 0, 1.17, -0.53, 1.2, 1.5, 0.025)
  box(stage, 0xe9ad65, 0, 1.92, -0.51, 1.3, 0.035, 0.035)
  box(stage, 0xe9ad65, 0, 0.42, -0.51, 1.3, 0.035, 0.035)
  cyl(stage, 0x529e9d, 0.72, 0.2, 0.45, 0.11, 0.16, 0.14, 16)
  ball(stage, 0xfff3d0, 0.72, 0.29, 0.45, 0.08)

  const haloCanvas = document.createElement('canvas')
  haloCanvas.width = haloCanvas.height = 128
  const haloContext = haloCanvas.getContext('2d'),
    haloGradient = haloContext.createRadialGradient(64, 64, 0, 64, 64, 64)
  haloGradient.addColorStop(0, 'rgba(255,255,255,0.95)')
  haloGradient.addColorStop(0.35, 'rgba(255,255,255,0.42)')
  haloGradient.addColorStop(1, 'rgba(255,255,255,0)')
  haloContext.fillStyle = haloGradient
  haloContext.fillRect(0, 0, 128, 128)
  const haloTexture = new T.CanvasTexture(haloCanvas)
  haloTexture.colorSpace = T.SRGBColorSpace

  // 全局有界的粒子池：最多 48 粒，不论同时触发多少次。
  const particleGeometry = new T.OctahedronGeometry(1, 0),
    particleMaterial = new T.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
    particleMesh = new T.InstancedMesh(
      particleGeometry,
      particleMaterial,
      MAX_PARTICLES,
    ),
    particleDummy = new T.Object3D(),
    particleColors = {
      stars: [0xfff2bd, 0xffe08a, 0xffffff, 0xffd0a0],
      petals: [0xffb7c8, 0xf58fa9, 0xffe0e8, 0xf7c4d4],
      bubbles: [0xbfe7ff, 0xd8f4ff, 0x9fd3f0, 0xffffff],
    }
  let particles = []
  particleMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  particleMesh.frustumCulled = false
  particleMesh.renderOrder = 4
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particleDummy.matrix.makeScale(0, 0, 0)
    particleMesh.setMatrixAt(i, particleDummy.matrix)
    particleMesh.setColorAt(i, new T.Color(0xffffff))
  }
  scene.add(particleMesh)

  function clearParticles() {
    particles = []
    for (let i = 0; i < MAX_PARTICLES; i++) {
      particleDummy.matrix.makeScale(0, 0, 0)
      particleMesh.setMatrixAt(i, particleDummy.matrix)
    }
    particleMesh.instanceMatrix.needsUpdate = true
  }

  function emitParticles(preset, count, duration) {
    if (!active) return
    const palette = particleColors[preset] || particleColors.stars,
      origin = active.root.position,
      halfW = Math.min(active.worldW * 0.35, 0.7),
      halfH = Math.min(active.worldH * 0.35, 0.55),
      centerY = origin.y + active.baseLift + active.worldH * 0.55
    for (let i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) particles.shift()
      const angle = Math.random() * TAU,
        r = Math.random() * 0.3,
        color = new T.Color(palette[i % palette.length]),
        p = {
          x: origin.x + Math.cos(angle) * halfW * r + (Math.random() - 0.5) * halfW,
          y: centerY + (Math.random() - 0.5) * 2 * halfH,
          z: origin.z + (Math.random() - 0.5) * 0.5,
          age: 0,
          duration: duration * (0.75 + Math.random() * 0.25),
          size: (preset === 'petals' ? 0.045 : 0.038) * (0.7 + Math.random() * 0.7),
          color,
          rotX: Math.random() * TAU,
          rotY: Math.random() * TAU,
          rotZ: Math.random() * TAU,
          spinX: (Math.random() - 0.5) * 4,
          spinY: (Math.random() - 0.5) * 4,
          spinZ: (Math.random() - 0.5) * 4,
        }
      if (preset === 'stars') {
        p.vx = Math.cos(angle) * (0.25 + Math.random() * 0.55)
        p.vy = 0.4 + Math.random() * 0.65
        p.vz = (Math.random() - 0.5) * 0.4
        p.gravity = -0.15
      } else if (preset === 'petals') {
        p.vx = Math.cos(angle) * (0.25 + Math.random() * 0.6)
        p.vy = -0.22 - Math.random() * 0.35
        p.vz = Math.sin(angle) * (0.15 + Math.random() * 0.3)
        p.gravity = -0.12
      } else {
        p.vx = Math.cos(angle) * (0.1 + Math.random() * 0.3)
        p.vy = 0.2 + Math.random() * 0.45
        p.vz = Math.sin(angle) * (0.1 + Math.random() * 0.25)
        p.gravity = 0.05
      }
      particles.push(p)
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.age += dt
      if (p.age >= p.duration) {
        particles.splice(i, 1)
        continue
      }
      p.vy += p.gravity * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
    }
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i]
      if (!p) {
        particleDummy.matrix.makeScale(0, 0, 0)
        particleMesh.setMatrixAt(i, particleDummy.matrix)
        continue
      }
      const t = p.age / p.duration,
        fade = Math.sin(Math.min(1, t) * Math.PI),
        scale = p.size * (0.55 + 0.45 * fade)
      particleDummy.position.set(p.x, p.y, p.z)
      particleDummy.rotation.set(
        p.rotX + p.spinX * p.age,
        p.rotY + p.spinY * p.age,
        p.rotZ + p.spinZ * p.age,
      )
      particleDummy.scale.setScalar(scale)
      particleDummy.updateMatrix()
      particleMesh.setMatrixAt(i, particleDummy.matrix)
      particleMesh.setColorAt(i, p.color)
    }
    particleMesh.instanceMatrix.needsUpdate = true
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true
  }

  if (!bubble) {
    bubble = document.createElement('div')
    bubble.className = 'dj-bubble'
    bubble.hidden = true
    document.body.append(bubble)
  }

  // -------------------------------------------------------------------------
  // 画灵本体

  function glowValueAt(t) {
    const g = active?.glow
    if (!g) return 0
    const k = clamp((t - g.start) / Math.max(0.001, g.fade), 0, 1)
    return g.from + (g.to - g.from) * k
  }

  function disposeActive() {
    if (machine) machine.recall()
    machine = null
    if (active) {
      scene.remove(active.root)
      active.planesGeometry?.dispose()
      active.baseGeometry?.dispose()
      active.shadowGeometry?.dispose()
      active.texture?.dispose()
      for (const material of active.materials || []) material.dispose()
      if (active.light) {
        active.light.dispose?.()
      }
      active = null
    }
    if (bubble) {
      bubble.hidden = true
      bubble.textContent = ''
    }
    clearParticles()
  }

  function uvScreen(event) {
    // 仅测试/调试用：把纹理坐标(u,v)映射到屏幕像素与 alpha。
    if (!active?.core) return null
    active.core.updateWorldMatrix(true, false)
    const local = new T.Vector3(
        (event.u - 0.5) * active.worldW,
        (event.v - 0.5) * active.worldH,
        0,
      ),
      world = active.core.localToWorld(local.clone()),
      projected = world.clone().project(cam),
      ix = Math.min(active.hitW - 1, Math.max(0, Math.floor(event.u * active.hitW))),
      iy = Math.min(
        active.hitH - 1,
        Math.max(0, Math.floor((1 - event.v) * active.hitH)),
      )
    return {
      x: (projected.x + 1) * 0.5 * innerWidth,
      y: (1 - projected.y) * 0.5 * innerHeight,
      alpha: active.hitAlpha[iy * active.hitW + ix],
    }
  }

  async function manifestRecord(record, { persistActive = true } = {}) {
    manifestSeq++
    const seq = manifestSeq
    const checked = validateSpell(record.spell)
    if (!checked.ok || !record.image) {
      tell('画灵的术式或图片不可用')
      if (persistActive) {
        activeId = ''
        writeActiveId('')
      }
      return false
    }
    disposeActive()
    let loaded
    try {
      loaded = await loadCutoutCanvas(record.image)
    } catch (error) {
      console.error('画灵图片无法读取', error)
      tell('画灵的图片丢失或损坏')
      if (persistActive) {
        activeId = ''
        writeActiveId('')
      }
      return false
    }
    if (seq !== manifestSeq) return false

    const root = new T.Group(),
      imageRoot = new T.Group()
    root.name = 'dj-spirit-root'
    imageRoot.name = 'dj-spirit-image'
    root.add(imageRoot)
    const aspect = loaded.width / loaded.height
    let worldH = MAX_IMAGE_H,
      worldW = worldH * aspect
    if (worldW > MAX_IMAGE_W) {
      worldW = MAX_IMAGE_W
      worldH = worldW / aspect
    }
    const texture = new T.CanvasTexture(loaded.canvas)
    texture.colorSpace = T.SRGBColorSpace
    texture.minFilter = T.LinearFilter
    texture.magFilter = T.LinearFilter
    texture.generateMipmaps = false
    texture.needsUpdate = true
    const planesGeometry = new T.PlaneGeometry(worldW, worldH)
    const coreMaterial = new T.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.02,
        side: T.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
      backMaterial = new T.MeshBasicMaterial({
        map: texture,
        color: 0x4b3a4f,
        transparent: true,
        alphaTest: 0.04,
        opacity: 0.42,
        side: T.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
      overlayMaterial = new T.MeshBasicMaterial({
        map: texture,
        color: 0xffd88a,
        transparent: true,
        opacity: 0,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      })
    const core = new T.Mesh(planesGeometry, coreMaterial),
      backing = new T.Mesh(planesGeometry, backMaterial),
      overlay = new T.Mesh(planesGeometry, overlayMaterial),
      centerY = BASE_LIFT + worldH / 2
    core.name = 'dj-spirit-core'
    backing.name = 'dj-spirit-backing'
    overlay.name = 'dj-spirit-glow'
    core.position.set(0, centerY, 0)
    backing.position.set(0, centerY, -0.018)
    backing.scale.set(1.015, 1.012, 1)
    overlay.position.set(0, centerY, 0.002)
    core.renderOrder = 2
    backing.renderOrder = 1
    overlay.renderOrder = 3
    overlay.visible = false
    imageRoot.add(backing, core, overlay)

    const haloMaterial = new T.SpriteMaterial({
        map: haloTexture,
        color: 0xffd88a,
        transparent: true,
        opacity: 0,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      halo = new T.Sprite(haloMaterial),
      haloSize = Math.max(worldW, worldH) * 1.85
    halo.name = 'dj-spirit-halo'
    halo.position.set(0, centerY, -0.03)
    halo.scale.set(haloSize, haloSize, 1)
    halo.renderOrder = 0
    halo.visible = false
    root.add(halo)

    const light = new T.PointLight(0xffd88a, 0, 4.2, 2)
    light.name = 'dj-spirit-light'
    light.position.set(0, centerY, 0.35)
    light.visible = false
    root.add(light)

    // 小底座、地面阴影与薄边都是这一只画灵自己的资源。
    const baseGeometry = new T.RingGeometry(0.44, 0.47, 36),
      baseMaterial = new T.MeshBasicMaterial({
        color: 0xe9ad65,
        transparent: true,
        opacity: 0.72,
        side: T.DoubleSide,
        depthWrite: false,
      }),
      baseMesh = new T.Mesh(baseGeometry, baseMaterial)
    baseMesh.name = 'dj-spirit-base'
    baseMesh.rotation.x = -Math.PI / 2
    baseMesh.position.y = 0.015
    root.add(baseMesh)
    const shadowGeometry = new T.CircleGeometry(0.42, 32),
      shadowMaterial = new T.MeshBasicMaterial({
        color: 0x5a4050,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
      shadow = new T.Mesh(shadowGeometry, shadowMaterial)
    shadow.name = 'dj-spirit-shadow'
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.011
    root.add(shadow)

    const home = new T.Vector3(SX, DAIS_TOP, SZ)
    root.position.copy(home)
    scene.add(root)

    const recordFeatures = record.features || {}
    active = {
      record,
      machine: null,
      root,
      imageRoot,
      core,
      overlay,
      halo,
      light,
      baseMesh,
      shadow,
      texture,
      planesGeometry,
      baseGeometry,
      shadowGeometry,
      materials: [
        coreMaterial,
        backMaterial,
        overlayMaterial,
        haloMaterial,
        baseMaterial,
        shadowMaterial,
      ],
      worldW,
      worldH,
      hitW: loaded.width,
      hitH: loaded.height,
      hitAlpha: loaded.alpha,
      home,
      glow: {
        color: /^#[0-9a-f]{6}$/i.test(recordFeatures.averageColor || '')
          ? recordFeatures.averageColor
          : '#ffd88a',
        value: 0,
        from: 0,
        to: 0,
        start: gameTime,
        fade: 0.6,
      },
      flashes: [],
      pose: null,
      follow: { on: false, distance: 1.4, speed: 2 },
      say: null,
      errors: new Map(),
      blocked: new Set(),
      phase: Math.random() * TAU,
      paused: false,
    }
    machine = createRuntime(checked.value)
    active.machine = machine
    if (persistActive) {
      activeId = record.id
      writeActiveId(record.id)
    }
    const events = machine.manifest(gameTime, distanceToHero(root.position))
    applyActions(events)
    return true
  }

  function distanceToHero(position) {
    return Math.hypot(position.x - hero.position.x, position.z - hero.position.z)
  }

  function recallSpirit({ persist = true } = {}) {
    manifestSeq++
    disposeActive()
    if (persist) {
      activeId = ''
      writeActiveId('')
    }
  }

  // -------------------------------------------------------------------------
  // 规则运行时与动作

  function logApply(kind, action) {
    debugLog({ kind, rule: action.rule, type: action.action?.type || action.type })
  }

  function applyActions(events) {
    if (!active) return
    for (const event of events) {
      if (!event || !event.action) continue
      if (active.blocked.has(event.rule)) continue
      try {
        applyAction(event.action, event.rule)
      } catch (error) {
        console.error('画灵动作出错', error)
        const count = (active.errors.get(event.rule) || 0) + 1
        active.errors.set(event.rule, count)
        if (count >= 3) active.blocked.add(event.rule)
      }
    }
  }

  function applyAction(action, rule) {
    const t = gameTime
    switch (action.type) {
      case 'glow': {
        if (action.color) active.glow.color = action.color
        active.glow.from = glowValueAt(t)
        active.glow.to = action.intensity
        active.glow.start = t
        active.glow.fade = action.fade
        break
      }
      case 'flash':
        active.flashes.push({
          start: t,
          rise: action.rise,
          fall: action.fall,
          intensity: action.intensity,
          color: action.color || active.glow.color,
        })
        if (active.flashes.length > 6) active.flashes.shift()
        break
      case 'pose':
        active.pose = {
          preset: action.preset,
          start: t,
          duration: action.duration,
          strength: action.strength,
        }
        break
      case 'particles':
        emitParticles(action.preset, action.count, action.duration)
        break
      case 'sound':
        for (let i = 0; i < action.notes.length; i++)
          note(action.notes[i], action.gap * i)
        break
      case 'say':
        active.say = { text: action.text, until: t + action.seconds }
        break
      case 'follow':
        active.follow.on = action.state === 'on'
        if (action.distance != null) active.follow.distance = action.distance
        if (action.speed != null) active.follow.speed = action.speed
        break
      case 'bless': {
        const id = active.record.id,
          now = Date.now()
        if (now < (blessUntil[id] || 0)) {
          debugLog({ kind: 'bless-cooling', rule })
          break
        }
        if (grantSprint(action.seconds)) {
          blessUntil[id] = now + action.cooldownSeconds * 1000
          writeBless(blessUntil)
          debugLog({ kind: 'bless', rule })
        } else {
          debugLog({ kind: 'bless-blocked', rule })
        }
        break
      }
    }
    logApply('action', { rule, action })
  }

  // -------------------------------------------------------------------------
  // 世界更新

  function update(dt, time) {
    gameTime = time
    updateCount++
    if (active) {
      const a = active
      if (a.machine) {
        const events = a.machine.tick(time, distanceToHero(a.root.position))
        applyActions(events)
      }
      const right = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0)
      right.y = 0
      if (right.lengthSq() < 0.0001) right.set(1, 0, 0)
      right.normalize()
      const target = a.follow.on
        ? new T.Vector3(
            hero.position.x + right.x * a.follow.distance,
            hero.position.y,
            hero.position.z + right.z * a.follow.distance,
          )
        : a.home
      const speed = a.follow.on ? Math.max(0.5, a.follow.speed) * 1.6 : 3.2
      a.root.position.lerp(target, 1 - Math.exp(-dt * speed))
      a.root.rotation.y = Math.atan2(
        cam.position.x - a.root.position.x,
        cam.position.z - a.root.position.z,
      )
      let offsetY = Math.sin(time * 1.8 + a.phase) * 0.03,
        rotY = 0,
        rotZ = 0
      if (a.pose) {
        const age = time - a.pose.start
        if (age >= a.pose.duration) a.pose = null
        else {
          const progress = clamp(age / a.pose.duration, 0, 1),
            s = a.pose.strength
          if (a.pose.preset === 'sway')
            rotZ = Math.sin(progress * TAU * 2) * 0.09 * s
          else if (a.pose.preset === 'spin') rotY = progress * TAU
          else if (a.pose.preset === 'hop')
            offsetY += Math.sin(progress * Math.PI) * 0.35 * s
        }
      }
      a.imageRoot.rotation.set(0, rotY, rotZ)
      a.imageRoot.position.set(0, offsetY, 0)
      let flash = 0,
        flashColor = null
      for (let i = a.flashes.length - 1; i >= 0; i--) {
        const f = a.flashes[i],
          age = time - f.start
        if (age < 0) continue
        if (age >= f.rise + f.fall) {
          a.flashes.splice(i, 1)
          continue
        }
        const v =
          age < f.rise
            ? (f.intensity * age) / f.rise
            : f.intensity * (1 - (age - f.rise) / f.fall)
        if (v > flash) {
          flash = v
          flashColor = f.color
        }
      }
      const glow = clamp(glowValueAt(time) + flash, 0, 1.5),
        color = flash > 0.001 && flashColor ? flashColor : a.glow.color,
        lit = glow > 0.002
      a.overlay.visible = lit
      a.overlay.material.color.set(color)
      a.overlay.material.opacity = clamp(glow / 1.5, 0, 1) * 0.95
      a.halo.visible = lit
      a.halo.material.color.set(color)
      a.halo.material.opacity = clamp(glow / 1.5, 0, 1) * 0.9
      a.light.visible = lit
      a.light.color.set(color)
      a.light.intensity = glow * 4
      if (a.say) {
        if (time >= a.say.until) a.say = null
      }
      if (a.say && bubble) {
        const point = new T.Vector3(
          a.root.position.x,
          a.root.position.y + BASE_LIFT + a.worldH + 0.15,
          a.root.position.z,
        )
        point.project(cam)
        if (point.z > 1 || point.z < -1) bubble.hidden = true
        else {
          bubble.hidden = false
          bubble.textContent = a.say.text
          bubble.style.left = ((point.x + 1) * 0.5 * innerWidth).toFixed(1) + 'px'
          bubble.style.top = ((1 - point.y) * 0.5 * innerHeight).toFixed(1) + 'px'
        }
      } else if (bubble) {
        bubble.hidden = true
      }
    } else if (bubble) {
      bubble.hidden = true
    }
    updateParticles(dt)
  }

  // -------------------------------------------------------------------------
  // 点选：透明像素返回 false，让主场景继续处理点击。
  const cursor = new T.Vector2(),
    raycaster = new T.Raycaster()

  function fireUse() {
    if (!active?.machine) return
    applyActions(active.machine.use(gameTime))
  }

  function tap(event) {
    if (!active?.core || !event) return false
    cursor.set(
      (event.clientX / innerWidth) * 2 - 1,
      1 - (event.clientY / innerHeight) * 2,
    )
    raycaster.setFromCamera(cursor, cam)
    const hit = raycaster.intersectObject(active.core, false)[0]
    if (!hit?.uv) return false
    const x = Math.min(
        active.hitW - 1,
        Math.max(0, Math.floor(hit.uv.x * active.hitW)),
      ),
      y = Math.min(
        active.hitH - 1,
        Math.max(0, Math.floor((1 - hit.uv.y) * active.hitH)),
      )
    if ((active.hitAlpha[y * active.hitW + x] || 0) <= 16) {
      debugLog({ kind: 'tap-transparent' })
      return false
    }
    debugLog({ kind: 'tap-opaque' })
    fireUse()
    return true
  }

  // -------------------------------------------------------------------------
  // UI 基础

  function h(tag, props, ...children) {
    const node = document.createElement(tag)
    if (props)
      for (const [key, value] of Object.entries(props)) {
        if (value == null || value === false) continue
        if (key === 'class') node.className = value
        else if (key === 'text') node.textContent = value
        else if (key.startsWith('on') && typeof value === 'function')
          node.addEventListener(key.slice(2).toLowerCase(), value)
        else if (key === 'disabled' || key === 'hidden' || key === 'checked')
          node[key] = !!value
        else if (key === 'value') node.value = value
        else node.setAttribute(key, value)
      }
    for (const child of children.flat())
      if (child != null)
        node.append(
          typeof child === 'string' ? document.createTextNode(child) : child,
        )
    return node
  }

  const button = (text, onclick, className = '') =>
    h('button', { class: className, text, onclick })
  const paragraph = (text, className = 'sub') =>
    h('p', { class: className, text })
  const message = (text, kind = '') =>
    h('p', { class: 'dj-message ' + kind, text })

  function startStep(title) {
    dialog(title, '')
    panel.classList.add('dianjing-dialog')
    const root = h('div', { id: 'dj-root', class: 'dj-root' })
    panel.append(root)
    return root
  }

  function sourceLabel(source) {
    return source === 'ai' ? '大肥鱼生成' : '本地模板'
  }

  function coverageClass(coverage) {
    return 'dj-cov ' + coverage
  }

  async function refreshRecords() {
    records = (await dbAll())
      .filter((record) => record && typeof record.id === 'string')
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    return records
  }

  function showError(root, text) {
    root.append(message(text, 'bad'))
  }

  // -------------------------------------------------------------------------
  // 画灵匣

  function renderBox(status) {
    const root = startStep('点睛台 · 画灵匣')
    root.append(
      paragraph(
        '同一时间只显形一只画灵。名字和用途由你决定；大肥鱼只写作草案，你确认后才会生效。',
      ),
    )
    if (status) root.append(message(status, 'good'))
    if (!records.length) {
      root.append(
        paragraph(
          '画灵匣还是空的。呈上一张 PNG、JPEG 或 WebP 图片，抠成保留原色的画灵，再给它起名、写下它在岛上的用途。',
        ),
      )
    } else {
      const list = h('div', { class: 'dj-list' })
      for (const record of records) {
        const isActive = active?.record.id === record.id
        const card = h('div', { class: 'dj-card' + (isActive ? ' active' : '') })
        const thumb = h('img', {
          class: 'dj-thumb',
          src: record.thumbnail || '',
          alt: '',
        })
        const info = h('div', { class: 'dj-info' })
        info.append(h('b', { class: 'dj-name', text: record.name }))
        const meta = h('div', { class: 'dj-meta' })
        meta.append(
          h('span', {
            class: 'dj-source ' + (record.source === 'ai' ? 'ai' : 'local'),
            text: sourceLabel(record.source),
          }),
          h('span', {
            class: coverageClass(record.coverage),
            text: coverageLabel(record.coverage),
          }),
        )
        if (record.limitations)
          meta.append(h('span', { class: 'dj-limit', title: record.limitations, text: '有未实现部分' }))
        info.append(
          meta,
          h('div', { class: 'dj-purpose', title: record.purpose, text: record.purpose }),
        )
        const actions = h('div', { class: 'dj-card-actions' })
        if (isActive)
          actions.append(
            button('召回', () => {
              const name = record.name
              recallSpirit()
              renderBox('已召回「' + name + '」')
            }),
          )
        else
          actions.append(
            button(
              '显形',
              async () => {
                const ok = await manifestRecord(record, { persistActive: true })
                if (ok) {
                  panel.close()
                  tell('「' + record.name + '」已在主岛显形')
                } else {
                  await refreshRecords()
                  renderBox('显形失败，请检查图片或重新生成术式')
                }
              },
              'main',
            ),
          )
        actions.append(button('改用途', () => startEdit(record)))
        actions.append(button('删除', () => removeRecord(record)))
        info.append(actions)
        card.append(thumb, info)
        list.append(card)
      }
      root.append(list)
    }
    const footer = h('div', { class: 'row dj-footer' })
    footer.append(
      button('新画灵', () => startNew(), 'main'),
      button('关闭', () => panel.close()),
    )
    root.append(footer)
  }

  async function removeRecord(record) {
    if (!window.confirm('删除画灵「' + record.name + '」？这会清掉它的图片、术式和画灵匣记录。')) return
    if (active?.record.id === record.id) recallSpirit()
    try {
      await dbDelete(record.id)
      delete blessUntil[record.id]
      writeBless(blessUntil)
      await refreshRecords()
      renderBox('已删除「' + record.name + '」')
    } catch (error) {
      console.error(error)
      renderBox('删除失败，存档没有改变')
    }
  }

  async function open() {
    try {
      await refreshRecords()
      ui = { mode: 'box' }
      renderBox()
    } catch (error) {
      console.error(error)
      tell('画灵匣暂时无法打开，请检查浏览器存储')
    }
  }

  function startEdit(record) {
    ui = {
      mode: 'details',
      editing: record,
      asset: {
        blob: record.image,
        thumbnail: record.thumbnail,
        width: record.width,
        height: record.height,
        features: record.features,
      },
      name: record.name,
      purpose: record.purpose,
      decoded: null,
      cut: null,
      error: '',
      proposal: null,
      generating: false,
      genSeq: 0,
    }
    renderDetails()
  }

  // -------------------------------------------------------------------------
  // 呈图 → 修图 → 定名

  function startNew() {
    ui = {
      mode: 'image',
      editing: null,
      asset: null,
      decoded: null,
      cut: null,
      tolerance: 40,
      brushMode: 'erase',
      brushSize: 24,
      name: '',
      purpose: '',
      error: '',
      proposal: null,
      generating: false,
      genSeq: 0,
    }
    renderImageStep()
  }

  function renderImageStep() {
    const root = startStep('点睛台 · 呈图')
    root.append(
      paragraph(
        '选择一张 PNG、JPEG 或 WebP 位图（不支持 SVG）。单文件不超过 12MB，原始单边不超过 4096 像素。图片只在本机处理，不上传原图。',
      ),
    )
    const input = h('input', {
      id: 'dj-file',
      class: 'dj-file',
      type: 'file',
      accept: 'image/png,image/jpeg,image/webp',
    })
    input.onchange = () => {
      const file = input.files?.[0]
      if (file) handleFile(file)
    }
    root.append(h('label', { class: 'dj-field-label', text: '呈上一张画' }), input)
    root.append(
      paragraph(
        '第一版的能力范围：透明底图直接采用 alpha；不透明图只保证纯色/干净背景的本地自动去底，并始终允许用擦除、恢复画笔和「重来」手工修整；不做复杂照片一键抠图、深度估计或背面补全。',
      ),
    )
    if (ui?.error) showError(root, ui.error)
    const footer = h('div', { class: 'row dj-footer' })
    footer.append(
      button('返回画灵匣', () => {
        ui = null
        if (panel.open) renderBox()
      }),
    )
    root.append(footer)
  }

  async function handleFile(file) {
    if (!ui) return
    ui.error = ''
    try {
      const decoded = await decodeImageFile(file)
      const cut = initialCutout(decoded, 40)
      ui.decoded = decoded
      ui.cut = cut
      ui.tolerance = 40
      ui.brushMode = 'erase'
      ui.brushSize = Math.max(
        8,
        Math.round(Math.min(decoded.width, decoded.height) * 0.05),
      )
      renderCutout()
    } catch (error) {
      console.warn('点睛：这张图片无法使用', error?.message || error)
      ui.error = error?.message || '图片读取失败，请换一张图片'
      renderImageStep()
    }
  }

  function renderCutout() {
    if (!ui?.decoded) return
    const d = ui.decoded,
      cut = ui.cut
    const root = startStep('点睛台 · 修边')
    root.append(
      paragraph(
        d.hasAlpha
          ? '检测到透明通道：直接采用原图的 alpha。仍可以用擦除 / 恢复画笔修整边缘。'
          : `背景较实：已按边框估计背景色 ${d.background?.hex || ''} 并去底。只保证纯色/干净背景；可调容差重新去底，或用擦除 / 恢复画笔手工修整。`,
      ),
    )
    const canvas = h('canvas', { id: 'dj-preview', class: 'dj-preview' })
    canvas.width = d.width
    canvas.height = d.height
    const wrap = h('div', { class: 'dj-canvas-wrap' }, canvas)
    root.append(wrap)
    const ctx = canvas.getContext('2d', { willReadFrequently: false })
    const paint = () =>
      ctx.putImageData(new ImageData(cut.data, d.width, d.height), 0, 0)
    paint()

    const msgEl = message('')
    let brush = 0
    const toPixel = (event) => {
      const rect = canvas.getBoundingClientRect()
      return {
        x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
        y: ((event.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
      }
    }
    canvas.onpointerdown = (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      event.preventDefault()
      canvas.setPointerCapture?.(event.pointerId)
      const point = toPixel(event)
      brush = { id: event.pointerId, last: point }
      strokeBrush(
        cut.data,
        d.original,
        d.width,
        d.height,
        point,
        point,
        ui.brushSize,
        ui.brushMode,
      )
      paint()
    }
    canvas.onpointermove = (event) => {
      if (!brush || brush.id !== event.pointerId) return
      event.preventDefault()
      const point = toPixel(event)
      strokeBrush(
        cut.data,
        d.original,
        d.width,
        d.height,
        brush.last,
        point,
        ui.brushSize,
        ui.brushMode,
      )
      brush.last = point
      paint()
    }
    const stopBrush = (event) => {
      if (brush && brush.id === event.pointerId) brush = 0
    }
    canvas.onpointerup = stopBrush
    canvas.onpointercancel = stopBrush

    let tolInput = null,
      tolValue = null
    if (!d.hasAlpha) {
      const tolRow = h('div', { class: 'row dj-tools-row' })
      tolInput = h('input', {
        type: 'range',
        id: 'dj-tolerance',
        min: '2',
        max: '120',
        step: '1',
        value: String(ui.tolerance),
      })
      tolValue = h('span', { class: 'dj-tool-value', text: String(ui.tolerance) })
      tolInput.oninput = () => {
        ui.tolerance = Number(tolInput.value)
        tolValue.textContent = tolInput.value
      }
      const redo = button('重新去底', () => {
        ui.cut = initialCutout(d, ui.tolerance)
        cut.data = ui.cut.data
        paint()
        msgEl.textContent = '已按新容差重新去底；手动修整已重置。'
        msgEl.className = 'dj-message'
      })
      tolRow.append(
        h('label', { text: '背景容差 ' }),
        tolInput,
        tolValue,
        redo,
      )
      root.append(tolRow)
    }

    const brushRow = h('div', { class: 'row dj-tools-row' })
    const eraseBtn = button('擦除', () => setBrush('erase'), 'on')
    const restoreBtn = button('恢复', () => setBrush('restore'))
    const sizeInput = h('input', {
      type: 'range',
      min: '4',
      max: '80',
      step: '1',
      value: String(ui.brushSize),
      class: 'dj-brush-size',
    })
    const sizeValue = h('span', {
      class: 'dj-tool-value',
      text: String(ui.brushSize),
    })
    sizeInput.oninput = () => {
      ui.brushSize = Number(sizeInput.value)
      sizeValue.textContent = sizeInput.value
    }
    function setBrush(mode) {
      ui.brushMode = mode
      eraseBtn.classList.toggle('on', mode === 'erase')
      restoreBtn.classList.toggle('on', mode === 'restore')
    }
    brushRow.append(
      h('span', { class: 'dj-tool-label', text: '画笔' }),
      eraseBtn,
      restoreBtn,
      h('label', { text: '大小 ' }),
      sizeInput,
      sizeValue,
    )
    root.append(brushRow)

    const resetRow = h('div', { class: 'row dj-tools-row' })
    resetRow.append(
      button('重来（回到原图）', () => {
        ui.cut = { data: new Uint8ClampedArray(d.original) }
        cut.data = ui.cut.data
        paint()
        msgEl.textContent = d.hasAlpha
          ? '已恢复原图的 alpha。'
          : '已回到原图（不透明）；可以重新去底或继续手工修边。'
        msgEl.className = 'dj-message'
      }),
      paragraph('擦除/恢复只改 alpha，不改原色。', 'sub dj-inline-note'),
    )
    root.append(resetRow, msgEl)

    const next = button(
      '下一步：起名写用途',
      async () => {
        if (!ui || ui.busy) return
        ui.busy = true
        next.disabled = true
        try {
          const asset = await buildCutoutAsset(cut.data, d.width, d.height)
          ui.asset = asset
          ui.busy = false
          ui.next = undefined
          if (!ui.purpose) ui.purpose = ''
          renderDetails()
        } catch (error) {
          console.error(error)
          ui.busy = false
          next.disabled = false
          msgEl.textContent = error?.message || '抠图没有可见内容，请恢复一部分'
          msgEl.className = 'dj-message bad'
        }
      },
      'main',
    )
    const footer = h('div', { class: 'row dj-footer' })
    footer.append(
      next,
      button('返回画灵匣', () => {
        ui = null
        if (panel.open) renderBox()
      }),
    )
    root.append(footer)
    // 让擦除按钮初始高亮与当前模式一致。
    if (ui.brushMode === 'restore') setBrush('restore')
  }

  function renderDetails() {
    if (!ui?.asset) return
    const root = startStep('点睛台 · 定名与用途')
    root.append(
      h(
        'div',
        { class: 'dj-detail-head' },
        h('img', {
          class: 'dj-detail-thumb',
          src: ui.asset.thumbnail || '',
          alt: '',
        }),
        paragraph(
          ui.editing
            ? '正在改写这只画灵的术式。直到你确认新草案前，原来的版本会一直保留。'
            : '先给它一个名字和一句在岛上生活的用途。',
        ),
      ),
    )
    const nameInput = h('input', {
      id: 'dj-name',
      type: 'text',
      maxlength: String(LIMITS.name),
      autocomplete: 'off',
      placeholder: '例如：守夜萤灯',
      value: ui.name || '',
    })
    const purposeInput = h('textarea', {
      id: 'dj-purpose',
      maxlength: String(LIMITS.purpose[1]),
      rows: '3',
      placeholder: '例如：有人靠近时慢慢亮起来，大家走了就熄灭',
      value: ui.purpose || '',
    })
    nameInput.oninput = () => (ui.name = nameInput.value)
    purposeInput.oninput = () => (ui.purpose = purposeInput.value)
    root.append(
      h('label', { class: 'dj-field-label', text: '名字（1–12 字）' }),
      nameInput,
      h('label', { class: 'dj-field-label', text: '用途（4–120 字）' }),
      purposeInput,
    )
    root.append(
      paragraph(
        '名字和用途是你的决定，大肥鱼不得改名或偷换用途。请大肥鱼点睛时会发送名称、用途和图片的颜色/尺寸摘要；不会上传原图。当前没有服务端或没有密钥时，会提供明确标注来源的本地模板。',
      ),
    )
    const msg = message('')
    root.append(msg)
    const generate = button(
      '请大肥鱼点睛',
      async () => {
        const checked = validateIdentity({
            name: nameInput.value,
            purpose: purposeInput.value,
          }),
          id = checked.value
        if (!checked.ok) {
          msg.textContent = checked.error
          msg.className = 'dj-message bad'
          ;(nameInput.value.trim().length < 1 ? nameInput : purposeInput).focus()
          return
        }
        ui.name = id.name
        ui.purpose = id.purpose
        nameInput.value = id.name
        purposeInput.value = id.purpose
        msg.textContent = ''
        generateProposal()
      },
      'main',
    )
    const footer = h('div', { class: 'row dj-footer' })
    if (!ui.editing && ui.decoded)
      footer.append(button('上一步：修图', () => renderCutout()))
    footer.append(
      button('返回画灵匣', () => {
        if (ui && ui.genSeq) ui.genSeq++
        if (panel.open) renderBox()
      }),
      generate,
    )
    root.append(footer)
  }

  // -------------------------------------------------------------------------
  // 生成与草案

  function makeLocalProposal(state, reason) {
    const envelope = localTemplate({
      purpose: state.purpose,
      features: state.asset.features,
    })
    return { source: 'local', envelope, reason }
  }

  function renderGenerating(state) {
    const root = startStep('点睛台 · 请大肥鱼点睛')
    root.append(
      paragraph(
        '大肥鱼正在把「' +
          (state.name || '画灵') +
          '」的用途写成法库里的术式……',
      ),
    )
    root.append(
      paragraph('如果长时间没有回应，可以关闭对话框后重试；这只画灵已经确认的旧版本不会受影响。'),
    )
    const footer = h('div', { class: 'row dj-footer' })
    footer.append(
      button('取消等待', () => {
        if (ui !== state) return
        state.genSeq++
        state.generating = false
        renderDetails()
      }),
    )
    root.append(footer)
  }

  function renderProposal() {
    if (!ui?.proposal) return
    const state = ui,
      { envelope, source, reason } = state.proposal
    const root = startStep('点睛台 · 术式草案')
    const banner = h('div', {
      class: 'dj-provenance ' + (source === 'ai' ? 'ai' : 'local'),
    })
    banner.append(
      h('strong', {
        text:
          source === 'ai'
            ? '来源：大肥鱼生成'
            : '来源：本地模板（不是大肥鱼生成）',
      }),
    )
    if (reason) banner.append(h('span', { text: ' · ' + reason }))
    root.append(banner)
    const coverage = h('div', { class: 'dj-proposal-head' })
    coverage.append(h('span', { class: coverageClass(envelope.coverage), text: coverageLabel(envelope.coverage) }))
    root.append(coverage)
    root.append(
      h(
        'blockquote',
        { class: 'dj-reply' },
        h('span', { class: 'dj-reply-label', text: source === 'ai' ? '大肥鱼说：' : '本地模板说：' }),
        envelope.reply,
      ),
    )
    if (envelope.limitations)
      root.append(
        h('p', { class: 'dj-limitations', text: '限制说明：' + envelope.limitations }),
      )
    const lines = envelope.spell ? summarizeSpell(envelope.spell) : []
    if (lines.length) {
      root.append(h('div', { class: 'dj-summary-label', text: '它会在什么情况下做什么：' }))
      const list = h('ol', { class: 'dj-rules' })
      for (const line of lines) list.append(h('li', { text: line }))
      root.append(list)
    } else {
      root.append(
        paragraph('这份草案没有给出可执行的术式。可以修改用途再试，或改用明确标注的本地模板。'),
      )
    }
    if (envelope.spell)
      root.append(
        h(
          'details',
          { class: 'dj-raw' },
          h('summary', { text: '查看原始术式 JSON' }),
          h('pre', { text: JSON.stringify(envelope.spell, null, 2) }),
        ),
      )

    const footer = h('div', { class: 'row dj-footer' })
    if (envelope.spell) {
      const confirm = button(
        source === 'ai' ? '点睛' : '用本地术式点睛',
        () => confirmProposal(confirm),
        'main',
      )
      confirm.id = 'dj-confirm'
      footer.append(confirm)
    } else if (source === 'ai') {
      footer.append(
        button('改用本地模板', () => {
          state.proposal = makeLocalProposal(
            state,
            '你选择了本地模板（不是大肥鱼生成）。',
          )
          renderProposal()
        }),
      )
    }
    footer.append(
      button('修改名称或用途', () => renderDetails()),
      button('让大肥鱼重试', () => generateProposal()),
      button('返回画灵匣', () => {
        if (ui === state) ui.genSeq++
        if (panel.open) renderBox()
      }),
    )
    root.append(footer)
  }

  async function generateProposal() {
    if (!ui?.asset) return
    const state = ui
    const checked = validateIdentity({ name: state.name, purpose: state.purpose })
    if (!checked.ok) {
      state.error = checked.error
      renderDetails()
      return
    }
    state.name = checked.value.name
    state.purpose = checked.value.purpose
    const body = {
      name: state.name,
      purpose: state.purpose,
      features: state.asset.features,
    }
    if (state.editing) {
      const previous = validateSpell(state.editing.spell)
      if (previous.ok) body.previousSpell = previous.value
    }
    const request = validateRequest(body)
    if (!request.ok) {
      const root = startStep('点睛台 · 定名与用途')
      root.append(message('请求内容不合法：' + request.error, 'bad'))
      root.append(button('返回修改', () => renderDetails()))
      return
    }
    const seq = ++state.genSeq
    state.generating = true
    state.proposal = null
    renderGenerating(state)

    let proposal
    if (location.protocol === 'file:') {
      proposal = makeLocalProposal(
        state,
        '当前是离线文件，没有可用服务端，已采用本地术式。',
      )
    } else {
      try {
        const response = await fetch('./api/dianjing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request.value),
        })
        if (!response.ok) throw new Error('server ' + response.status)
        const out = await response.json()
        if (out.offline) {
          proposal = makeLocalProposal(
            state,
            '当前没有配置大肥鱼密钥，已采用本地术式。',
          )
        } else if (out.ok === true) {
          const envelope = validateEnvelope({
            reply: out.reply,
            coverage: out.coverage,
            limitations: out.limitations,
            spell: out.spell,
          })
          if (!envelope.ok) throw new Error('invalid envelope')
          proposal = { source: 'ai', envelope: envelope.value }
        } else throw new Error('bad response')
      } catch (error) {
        console.warn('点睛联网未成功，已改用本地模板', error?.message || error)
        proposal = makeLocalProposal(
          state,
          '大肥鱼暂时联系不上或返回的术式未通过校验，已采用本地术式。',
        )
      }
    }
    if (ui !== state || seq !== state.genSeq || !panel.open) return
    state.generating = false
    state.proposal = proposal
    renderProposal()
  }

  async function confirmProposal(buttonEl) {
    if (!ui?.proposal?.envelope.spell) return
    const state = ui,
      { envelope, source } = state.proposal
    const checked = validateEnvelope({
      reply: envelope.reply,
      coverage: envelope.coverage,
      limitations: envelope.limitations,
      spell: envelope.spell,
    })
    if (!checked.ok) {
      if (panel.open) renderDetails()
      return
    }
    buttonEl.disabled = true
    const now = Date.now(),
      old = state.editing
    const record = {
      id: old?.id || crypto.randomUUID(),
      name: state.name,
      purpose: state.purpose,
      image: state.asset.blob,
      thumbnail: state.asset.thumbnail,
      width: state.asset.width,
      height: state.asset.height,
      features: state.asset.features,
      spell: checked.value.spell,
      reply: checked.value.reply,
      coverage: checked.value.coverage,
      limitations: checked.value.limitations,
      source,
      createdAt: old?.createdAt || now,
      updatedAt: now,
    }
    try {
      await dbPut(record)
    } catch (error) {
      console.error(error)
      if (panel.open) {
        const root = startStep('点睛台 · 保存失败')
        root.append(message('画灵没有保存成功，原来的版本和存档没有改变。', 'bad'))
        root.append(button('返回修改', () => renderDetails()))
      }
      return
    }
    try {
      await refreshRecords()
    } catch (error) {
      console.error(error)
    }
    sound()
    if (ui === state) ui.genSeq++
    const shown = await manifestRecord(record, { persistActive: true })
    if (!shown) {
      if (panel.open) renderBox('新术式已经保存，但画灵暂时无法显形')
      return
    }
    if (panel.open) panel.close()
    tell('「' + record.name + '」已点睛显形')
  }

  // -------------------------------------------------------------------------
  // 恢复与清理：刷新后显形、关闭对话框清掉草稿

  panel.addEventListener('close', () => {
    if (ui) {
      if (ui.genSeq) ui.genSeq++
      ui = null
    }
  })

  async function restoreActive() {
    if (!activeId) return
    try {
      const all = await refreshRecords()
      const record = all.find((item) => item.id === activeId)
      if (!record) {
        activeId = ''
        writeActiveId('')
        return
      }
      const shown = await manifestRecord(record, { persistActive: false })
      if (!shown) {
        activeId = ''
        writeActiveId('')
      }
    } catch (error) {
      console.error('恢复画灵失败', error)
    }
  }

  restoreActive()

  return {
    open,
    update,
    tap,
    debug: {
      active() {
        if (!active) return null
        return {
          id: active.record.id,
          name: active.record.name,
          purpose: active.record.purpose,
          source: active.record.source,
          coverage: active.record.coverage,
          limitations: active.record.limitations,
          position: active.root.position.toArray(),
          worldW: active.worldW,
          worldH: active.worldH,
          follow: active.follow.on,
          followDistance: active.follow.distance,
          glow: +glowValueAt(gameTime).toFixed(3),
          pose: active.pose?.preset || null,
          say: active.say?.text || null,
          blockedRules: [...active.blocked],
          blessUntil: blessUntil[active.record.id] || 0,
          machineActive: active.machine?.active || false,
        }
      },
      events() {
        return [...eventLog]
      },
      uv(u, v) {
        return uvScreen({ u, v })
      },
      activeId() {
        return activeId
      },
      records: async () => refreshRecords(),
      blessUntil(id) {
        return blessUntil[id] || 0
      },
      clock() {
        return { gameTime, updateCount, now: performance.now() }
      },
      sceneAudit() {
        // 直接遍历 scene：只统计带有本模块标记的画灵子树，不把共享的
        // haloTexture、粒子池几何体或原场景静态灯/网格算进来。
        const roots = scene.children.filter((child) => child.name === 'dj-spirit-root')
        let spiritLights = 0,
          spiritMeshes = 0,
          spiritSprites = 0
        for (const root of roots)
          root.traverse((object) => {
            if (object.isLight) spiritLights++
            else if (object.isSprite) spiritSprites++
            else if (object.isMesh) spiritMeshes++
          })
        return {
          spiritRootsInScene: roots.length,
          activeRootInScene: !!active && scene.children.includes(active.root),
          spiritLightsInScene: spiritLights,
          spiritMeshesInScene: spiritMeshes,
          spiritSpritesInScene: spiritSprites,
          liveParticles: particles.length,
          particlePoolSize: MAX_PARTICLES,
          particlePoolInScene: scene.children.includes(particleMesh),
          sharedHaloTexturePresent: !!haloTexture,
        }
      },
    },
  }
}
