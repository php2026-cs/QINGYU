import * as T from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
export const lump = [[0, 0, 0, 0.53, 0.51, 0.53, '#ed9976']]
const N = 52,
  half = N / 2,
  plane = N * N
const idx = (x, y, z) => x + y * N + z * plane
export function valid(parts) {
  return (
    Array.isArray(parts) &&
    parts.length > 0 &&
    parts.length <= 40 &&
    parts.every(
      (a) =>
        Array.isArray(a) &&
        a.length === 7 &&
        a
          .slice(0, 6)
          .every(
            (v, i) =>
              Number.isFinite(v) &&
              (i < 3 ? Math.abs(v) < 0.86 : v >= 0.03 && v < 0.9),
          ) &&
        /^#[a-f0-9]{6}$/i.test(a[6]),
    )
  )
}
export function form(parts) {
  if (!valid(parts)) throw Error('形体超出陶轮范围')
  const model = {
    field: new Float32Array(N ** 3).fill(-1),
    rgb: new Uint8Array(N ** 3 * 3),
  }
  for (const [cx, cy, cz, rx, ry, rz, color] of parts) {
    const col = new T.Color(color)
    for (let z = 2; z < N - 2; z++)
      for (let y = 2; y < N - 2; y++)
        for (let x = 2; x < N - 2; x++) {
          const k = idx(x, y, z)
          const value =
            (1 -
              Math.sqrt(
                ((x / half - 1 - cx) / rx) ** 2 +
                  ((y / half - 1 - cy) / ry) ** 2 +
                  ((z / half - 1 - cz) / rz) ** 2,
              )) *
            Math.min(rx, ry, rz)
          if (value > model.field[k]) {
            model.field[k] = value
            if (value > -0.12) {
              model.rgb[3 * k] = Math.round(col.r * 255)
              model.rgb[3 * k + 1] = Math.round(col.g * 255)
              model.rgb[3 * k + 2] = Math.round(col.b * 255)
            }
          }
        }
  }
  return model
}
// Use a single polygonizer. Saved models own only their active triangles.
let volume
export function geometry({ field, rgb }) {
  if (!volume) {
    volume = new MarchingCubes(
      N,
      new T.MeshStandardMaterial(),
      false,
      true,
      80000,
    )
    volume.isolation = 0
  }
  volume.field.set(field)
  volume.normal_cache.fill(0)
  for (let i = 0; i < rgb.length; i++) volume.palette[i] = rgb[i] / 255
  volume.update()
  const g = new T.BufferGeometry()
  for (const name of ['position', 'color', 'normal']) {
    const a = volume.geometry.attributes[name]
    g.setAttribute(
      name,
      new T.BufferAttribute(a.array.slice(0, 3 * volume.count), 3),
    )
  }
  g.normalizeNormals()
  return g
}
export function brush(
  model,
  point,
  normal,
  tool,
  radius,
  power,
  color,
  mirror,
) {
  const { field, rgb } = model,
    old = field.slice(),
    col = new T.Color(color),
    r = radius * half
  for (const s of mirror ? [1, -1] : [1]) {
    const center = point
      .clone()
      .multiply(new T.Vector3(s, 1, 1))
      .addScalar(1)
      .multiplyScalar(half)
    const n = normal.clone().multiply(new T.Vector3(s, 1, 1))
    const low = (v) => Math.max(2, Math.floor(v - r)),
      high = (v) => Math.min(N - 3, Math.ceil(v + r))
    for (let z = low(center.z); z <= high(center.z); z++)
      for (let y = low(center.y); y <= high(center.y); y++)
        for (let x = low(center.x); x <= high(center.x); x++) {
          const dx = x - center.x,
            dy = y - center.y,
            dz = z - center.z,
            d = Math.sqrt(dx * dx + dy * dy + dz * dz)
          if (d >= r) continue
          const k = idx(x, y, z),
            w = (1 - (d * d) / r / r) ** 2 * power,
            f = old[k]
          let value = f
          switch (tool) {
            case '添泥':
              value = Math.max(f, ((r * 0.78 - d) / half) * power)
              break
            case '削减':
              value = Math.min(f, ((d - r * 0.78) / half) * power)
              break
            case '拉伸':
              value = f + w * 0.115
              break
            case '按压':
              value = f - w * 0.103
              break
            case '刻线':
              value = f - w * w * 0.18
              break
            case '切平':
              value = Math.min(
                f,
                -(dx * n.x + dy * n.y + dz * n.z + 0.19 * r) / half,
              )
              break
            case '平滑': {
              const mean =
                (old[k - 1] +
                  old[k + 1] +
                  old[k - N] +
                  old[k + N] +
                  old[k - plane] +
                  old[k + plane]) /
                6
              value = f + (mean - f) * w
              break
            }
          }
          field[k] = value
          if (tool === '上色' || (value > f && f < 0)) {
            const strength = tool === '上色' ? Math.min(1, w * 2.5) : 1
            for (let j = 0; j < 3; j++)
              rgb[k * 3 + j] = Math.round(
                T.MathUtils.lerp(
                  rgb[k * 3 + j],
                  col[['r', 'g', 'b'][j]] * 255,
                  strength,
                ),
              )
          }
        }
  }
}
