import { Box3, InstancedMesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { finish, tintCourts } from './finishes'
import { scene } from './sky'
import { islands } from './terrain'
import { addCourts } from './court-paths'
import url from './models/sky-courts.glb?url'

const groups = []
// Cut away complete foreground modules, keeping the paving under the player.
// Only rebuild the instance list when a part enters/leaves the cutaway.
export function frameCourts(p, yaw, distance) {
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw)
  for (const { batch, parts } of groups) {
    let dirty = false
    for (const part of parts) {
      const x = part.center.x - p.x,
        z = part.center.z - p.z
      const behind = x * dx + z * dz
      const cut =
        x * x + z * z > 60 * 60 ||
        (part.top > p.y + 0.8 &&
          behind > part.margin &&
          behind < distance + part.width &&
          Math.abs(x * dz - z * dx) < part.width + 1.05)
      if (cut !== part.cut) {
        dirty = true
        part.cut = cut
      }
    }
    if (!dirty) continue
    batch.count = 0
    for (const part of parts)
      if (!part.cut) batch.setMatrixAt(batch.count++, part.matrix)
    batch.instanceMatrix.needsUpdate = true
  }
}

// Re-anchor each Blender collection to its island's live bridge axis.
export async function loadCourts() {
  try {
    const { scene: kit } = await new GLTFLoader().loadAsync(url)
    const batches = new Map()
    islands.forEach(({ x, z, yaw }, i) => {
      const court = kit.getObjectByName('Court' + i)
      court.position.set(x, 0, z)
      court.rotation.set(0, yaw, 0)
      court.updateMatrixWorld(true)
      court.traverse((o) => {
        if (!o.isMesh) return
        const g = o.geometry
        if (!batches.has(g)) batches.set(g, [])
        const bounds = new Box3().setFromObject(o)
        const size = bounds.getSize(new Vector3())
        const width = Math.hypot(size.x, size.z) / 2
        batches.get(g).push({
          matrix: o.matrixWorld,
          center: bounds.getCenter(new Vector3()),
          top: bounds.max.y,
          width,
          margin: o.name.startsWith('stair') ? width + 0.2 : 0.48,
          cut: false,
        })
      })
    })
    const stone = finish(0xffffff, { kit: true })
    for (const [geometry, parts] of batches) {
      tintCourts(geometry)
      const batch = new InstancedMesh(geometry, stone, parts.length)
      parts.forEach((part, i) => batch.setMatrixAt(i, part.matrix))
      batch.computeBoundingSphere()
      batch.receiveShadow = true
      batch.castShadow = true
      scene.add(batch)
      groups.push({ batch, parts })
    }
    addCourts()
    document.body.dataset.courts = 'ready'
  } catch (error) {
    console.error('Sky courts unavailable', error)
    document.body.dataset.courts = 'failed'
  }
}
