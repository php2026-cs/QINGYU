// Loads the Blender-authored diorama kit and dresses all seven islands.
// The kit is inlined as a data URL so the offline single-file build stays
// self-contained. Lower strata are decorative; the raised promenade gets
// matching oriented-box colliders so it can actually be walked on.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { scene } from './sky'
import { islands, annex, local } from './terrain'
import { accents } from './land'
import { solid } from './physics'
import assetURL from './models/diorama-base.glb?inline'

const COLOURS = {
    BaseWarm: 0xffe8ce,
    BaseCool: 0xc8bddd,
    BaseTrim: 0xe9ad65,
    BaseLeaf: 0x9ccfbe,
    BaseBloom: 0xf5c3ba,
    PromWarm: 0xfff6e1,
    PromTrim: 0xe9ad65,
  },
  Y_SCALE = 10,
  PROM_TOP = 0.3,
  PROM_INNER = 0.9,
  PROM_OUTER = 0.99,
  PROM_GAP = 0.34,
  PROM_SEGMENTS = 40

let started = false

function dress(root, index) {
  const accent = accents[index] ?? 0xf4a993
  const baseTurn = index * 0.61
  root.traverse((o) => {
    if (!o.isMesh) return
    const name = (o.name || o.parent?.name || '').replace(/\.\d+$/, '')
    const isProm = name.startsWith('Prom')
    if (isProm) o.visible = index < 6
    if (isProm && index >= 6) return
    const material = o.material.clone()
    material.color.setHex(
      name === 'BaseTint' ? accent : (COLOURS[name] ?? 0xffe8ce),
    )
    material.roughness = 0.9
    material.metalness = 0
    material.flatShading = true
    material.needsUpdate = true
    o.material = material
    o.castShadow = !isProm ? false : true
    o.receiveShadow = true
    if (!isProm) o.rotation.y = baseTurn
  })
}

function addPromenadeColliders(island, index) {
  const span = Math.PI * 2 - PROM_GAP * 2,
    step = span / PROM_SEGMENTS,
    outer = island.r * PROM_OUTER,
    mid = island.r * ((PROM_INNER + PROM_OUTER) / 2),
    radial = (island.r * (PROM_OUTER - PROM_INNER)) / 2,
    tangent = outer * Math.tan(step / 2) * 1.04
  for (let j = 0; j < PROM_SEGMENTS; j++) {
    const a = PROM_GAP + (j + 0.5) * step,
      x = mid * Math.sin(a),
      z = mid * Math.cos(a),
      [wx, wz] = local(index, x, z)
    solid(wx, wz, tangent, PROM_TOP, radial, island.yaw + a)
  }
}

export function setupDiorama() {
  if (started) return
  started = true
  new GLTFLoader().load(
    assetURL,
    (gltf) => {
      const template = gltf.scene
      for (const [index, island] of islands.entries()) {
        const root = template.clone(true)
        root.position.set(island.x, 0, island.z)
        root.rotation.y = island.yaw
        root.scale.set(island.r, Y_SCALE, island.r)
        dress(root, index)
        scene.add(root)
        if (index < 6) addPromenadeColliders(island, index)
      }
      // The reward islet gets the same layered strata, without a promenade.
      const islet = template.clone(true)
      islet.position.set(annex.x, 0, annex.z)
      islet.scale.set(annex.r, Y_SCALE, annex.r)
      dress(islet, 6)
      scene.add(islet)
      document.body.dataset.diorama = 'ready'
    },
    undefined,
    (error) => {
      console.error('diorama kit failed to load', error)
      document.body.dataset.diorama = 'failed'
    },
  )
}
