// Rich AI-clay plans: named, optionally shaped/rotated parts plus bounded tool
// strokes. Kept separate from clay.js so ordinary hand/clay demos keep their
// strict 7-number-part contract. Everything here is deterministic and testable
// in Node; only the visual-review renderer in sculpt-ai.js touches the DOM.
import * as T from 'three'
import { brush, N, half, plane } from './clay.js'

export const SHAPES = ['ellipsoid', 'box', 'cylinder', 'cone', 'ring']
export const VISUAL_KEYS = [
  'identity',
  'proportion',
  'face',
  'surface',
  'color',
  'allAngles',
]

export function validSculpt(parts) {
  return (
    Array.isArray(parts) &&
    parts.length > 0 &&
    parts.length <= 40 &&
    parts.every(
      (part) =>
        Array.isArray(part) &&
        (part.length === 7 ||
          (part.length === 9 &&
            SHAPES.includes(part[7]) &&
            Array.isArray(part[8]) &&
            part[8].length === 3 &&
            part[8].every(Number.isFinite))) &&
        part
          .slice(0, 6)
          .every(
            (v, i) =>
              Number.isFinite(v) &&
              (i < 3 ? Math.abs(v) < 0.86 : v >= 0.03 && v < 0.9),
          ) &&
        /^#[a-f0-9]{6}$/i.test(part[6]),
    )
  )
}

export function partNames(names, parts) {
  return parts.map((_, i) =>
    typeof names?.[i] === 'string' ? names[i].slice(0, 40) : '部件' + i,
  )
}

export function applyEdits(plan, edits) {
  if (!Array.isArray(edits) || !edits.length || edits.length > 8) return null
  if (!plan || !validSculpt(plan.parts)) return null
  const parts = structuredClone(plan.parts),
    names = partNames(plan.partNames, parts),
    used = new Set()
  for (const edit of edits) {
    if (
      !edit ||
      !Number.isInteger(edit.index) ||
      edit.index < 0 ||
      edit.index >= parts.length ||
      used.has(edit.index) ||
      !validSculpt([edit.part])
    )
      return null
    const part = edit.part
    if (
      part
        .slice(0, 3)
        .some((v, i) => Math.abs(v) + part[i + 3] > 0.94)
    )
      return null
    used.add(edit.index)
    parts[edit.index] = structuredClone(part)
    if (typeof edit.name === 'string') names[edit.index] = edit.name.slice(0, 40)
  }
  return { ...plan, parts, partNames: names }
}

export function partRotation(part) {
  const [x, y, z] = (part[8] || [0, 0, 0]).map((v) => (v * Math.PI) / 180),
    a = Math.cos(x),
    b = Math.sin(x),
    c = Math.cos(y),
    d = Math.sin(y),
    e = Math.cos(z),
    f = Math.sin(z)
  return [
    e * c,
    f * c,
    -d,
    e * d * b - f * a,
    f * d * b + e * a,
    c * b,
    e * d * a + f * b,
    f * d * a - e * b,
    c * a,
  ]
}

export function shapeDistance(x, y, z, rx, ry, rz, shape) {
  const a = x / rx,
    b = y / ry,
    c = z / rz,
    m = Math.min(rx, ry, rz)
  if (shape === 'box')
    return (
      (1 -
        Math.pow(
          Math.pow(Math.abs(a), 6) +
            Math.pow(Math.abs(b), 6) +
            Math.pow(Math.abs(c), 6),
          1 / 6,
        )) *
      m
    )
  if (shape === 'cylinder')
    return (1 - Math.max(Math.hypot(a, c), Math.abs(b))) * m
  if (shape === 'cone')
    return (
      Math.min(1 - Math.abs(b), (1 - b) * 0.5 - Math.hypot(a, c)) * m
    )
  if (shape === 'ring')
    return (
      (0.28 - Math.hypot(Math.hypot(a, c) - 0.7, b * 0.28)) * m
    )
  return (1 - Math.hypot(a, b, c)) * m
}

export function voxelizeSculpt(parts, segmentation = false) {
  if (!validSculpt(parts)) throw Error('形体超出陶轮范围')
  const model = {
      field: new Float32Array(N ** 3).fill(-1),
      rgb: new Uint8Array(N ** 3 * 3),
    },
    owner = new Float32Array(N ** 3).fill(-Infinity),
    partIds = segmentation ? new Int16Array(N ** 3).fill(-1) : null
  for (const [partIndex, part] of parts.entries()) {
    const [cx, cy, cz, rx, ry, rz, color, shape = 'ellipsoid'] = part,
      R = partRotation(part),
      col = new T.Color(color),
      rad = Math.hypot(rx, ry, rz) + 0.08,
      low = (v) => Math.max(2, Math.floor((v - rad + 1) * half)),
      high = (v) => Math.min(N - 3, Math.ceil((v + rad + 1) * half))
    for (let z = low(cz); z <= high(cz); z++)
      for (let y = low(cy); y <= high(cy); y++)
        for (let x = low(cx); x <= high(cx); x++) {
          const X = x / half - 1 - cx,
            Y = y / half - 1 - cy,
            Z = z / half - 1 - cz,
            i = x + y * N + z * plane,
            d = shapeDistance(
              R[0] * X + R[1] * Y + R[2] * Z,
              R[3] * X + R[4] * Y + R[5] * Z,
              R[6] * X + R[7] * Y + R[8] * Z,
              rx,
              ry,
              rz,
              shape,
            )
          if (d > model.field[i]) model.field[i] = d
          const priority = d / Math.min(rx, ry, rz)
          if (d > -0.045 && priority > owner[i]) {
            owner[i] = priority
            if (partIds && d > 0) partIds[i] = partIndex
            model.rgb[3 * i] = Math.round(col.r * 255)
            model.rgb[3 * i + 1] = Math.round(col.g * 255)
            model.rgb[3 * i + 2] = Math.round(col.b * 255)
          }
        }
  }
  if (partIds) model.partIds = partIds
  return model
}

export const STROKE_TOOLS = [
  '添泥',
  '削减',
  '拉伸',
  '按压',
  '刻线',
  '切平',
  '平滑',
  '上色',
]

export function validateStrokes(input) {
  if (!Array.isArray(input)) return []
  return input.slice(0, 48).flatMap((stroke) => {
    if (
      !stroke ||
      !STROKE_TOOLS.includes(stroke.tool) ||
      !Array.isArray(stroke.p) ||
      stroke.p.length !== 3 ||
      !stroke.p.every(Number.isFinite)
    )
      return []
    const normal =
      Array.isArray(stroke.normal) &&
      stroke.normal.length === 3 &&
      stroke.normal.every(Number.isFinite)
        ? new T.Vector3(...stroke.normal)
        : new T.Vector3(0, 0, 1)
    if (normal.lengthSq() < 0.001) normal.set(0, 0, 1)
    normal.normalize()
    return [
      {
        tool: stroke.tool,
        p: stroke.p.map((v) => Math.max(-0.9, Math.min(0.9, v))),
        normal: normal.toArray(),
        radius: Math.max(0.04, Math.min(0.38, Number(stroke.radius) || 0.12)),
        power: Math.max(0.15, Math.min(1, Number(stroke.power) || 0.7)),
        color: /^#[0-9a-f]{6}$/i.test(stroke.color)
          ? stroke.color
          : '#d9b8a0',
        mirror: stroke.mirror === true,
      },
    ]
  })
}

export function buildSculpt(parts, strokes = []) {
  const model = voxelizeSculpt(parts)
  for (const stroke of validateStrokes(strokes))
    brush(
      model,
      new T.Vector3(...stroke.p),
      new T.Vector3(...stroke.normal),
      stroke.tool,
      stroke.radius,
      stroke.power,
      stroke.color,
      stroke.mirror,
    )
  return model
}

export function inspectSculpt(model) {
  const f = model.field,
    n = Math.round(Math.cbrt(f.length)),
    seen = new Uint8Array(f.length),
    queue = new Int32Array(f.length),
    sizes = [],
    lo = [n, n, n],
    hi = [0, 0, 0]
  let total = 0,
    edge = 0
  const projections = [
    new Uint8Array(144),
    new Uint8Array(144),
    new Uint8Array(144),
  ]
  for (let i = 0; i < f.length; i++) {
    if (!(f[i] > 0)) continue
    const x = i % n,
      y = Math.floor(i / n) % n,
      z = Math.floor(i / (n * n))
    total++
    for (const [k, v] of [x, y, z].entries()) {
      lo[k] = Math.min(lo[k], v)
      hi[k] = Math.max(hi[k], v)
    }
    if (Math.min(x, y, z) < 3 || Math.max(x, y, z) > n - 4) edge++
    const a = Math.min(11, Math.floor((x * 12) / n)),
      b = Math.min(11, Math.floor((y * 12) / n)),
      c = Math.min(11, Math.floor((z * 12) / n))
    projections[0][(11 - b) * 12 + a] = 1
    projections[1][(11 - b) * 12 + c] = 1
    projections[2][(11 - c) * 12 + a] = 1
    if (seen[i]) continue
    let head = 0,
      tail = 1
    queue[0] = i
    seen[i] = 1
    while (head < tail) {
      const j = queue[head++],
        xx = j % n,
        yy = Math.floor(j / n) % n,
        zz = Math.floor(j / (n * n))
      for (const k of [
        xx > 0 ? j - 1 : -1,
        xx < n - 1 ? j + 1 : -1,
        yy > 0 ? j - n : -1,
        yy < n - 1 ? j + n : -1,
        zz > 0 ? j - n * n : -1,
        zz < n - 1 ? j + n * n : -1,
      ])
        if (k >= 0 && !seen[k] && f[k] > 0) {
          seen[k] = 1
          queue[tail++] = k
        }
    }
    sizes.push(tail)
  }
  sizes.sort((a, b) => b - a)
  return {
    voxels: total,
    components: sizes.length,
    largest: sizes[0] || 0,
    detached: total - (sizes[0] || 0),
    edge,
    bounds: total
      ? lo.map((v, i) => Math.round(((hi[i] - v + 1) * 200) / n) / 100)
      : [0, 0, 0],
    silhouettes: projections.map((p) =>
      Array.from({ length: 12 }, (_, i) =>
        Array.from(p.slice(i * 12, i * 12 + 12), (v) => (v ? '#' : '.'))
          .join(''),
      ).join('\n'),
    ),
  }
}

export function sculptQuality(report) {
  return report.voxels
    ? 1 - report.detached / report.voxels - (2 * report.edge) / report.voxels
    : -10
}

export function solidPass(report) {
  return report.voxels > 0 && report.components === 1 && report.edge === 0
}

export function visualScore(scores) {
  if (
    !scores ||
    !VISUAL_KEYS.every(
      (key) =>
        typeof scores[key] === 'number' &&
        Number.isFinite(scores[key]) &&
        scores[key] >= 0 &&
        scores[key] <= 10,
    )
  )
    return null
  return VISUAL_KEYS.reduce((sum, key) => sum + scores[key], 0) / 6
}

export function visualPass(scores, minimumAverage = 8) {
  const average = visualScore(scores)
  return (
    average !== null &&
    average >= minimumAverage &&
    VISUAL_KEYS.every((key) => scores[key] >= 8)
  )
}

export function visualLabel(status) {
  return status === 'passed'
    ? 'AI 初稿视觉验收通过'
    : status === 'rejected'
      ? '视觉未通过 · 可编辑草稿'
      : '未完成视觉验收 · 可编辑草稿'
}
