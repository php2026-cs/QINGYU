// Shape-based, scale-free properties for the "usable clay" trials.
// Every saved work is measured on its voxel field, not on its triangle mesh,
// so the numbers stay stable across export, paint and screen size.
import * as T from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { upgrade, N } from './clay.js'

// Relative to water. A solid lump of clay is heavier than the same volume of
// water; only shapes with a loose/concave outer hull (bowls, rings, boats,
// hollow shells) can float.
export const CLAY_DENSITY = 1.25
export const FLOAT_LINE = 1.15,
  WIND_LINE = 2.0,
  CONTACT_LINE = 0.25,
  OFFSET_LINE = 0.45,
  SLENDER_LINE = 2.8,
  COM_LINE = 0.7

export const TRIAL_RULES = {
  float: {
    title: '浮舟',
    verb: '试浮力',
    metric: '浮力',
    need: String(FLOAT_LINE),
    unit: '×',
    hint: '把作品掏空或做成碗、圈、船形，让外轮廓包住更多空间。',
  },
  stable: {
    title: '稳台',
    verb: '试承重',
    metric: '稳重',
    need: String(CONTACT_LINE),
    unit: '',
    hint: '需要平而宽的底面、较低的重心，不能太瘦高或重心偏在一侧。',
  },
  wind: {
    title: '御风',
    verb: '试御风',
    metric: '受风',
    need: WIND_LINE.toFixed(1),
    unit: '×',
    hint: '需要又轻又有迎风面的形状，例如薄帆、空心壳或带翼的作品。',
  },
}

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

function hullVolume(points) {
  if (points.length < 4) return 0
  let geometry
  try {
    geometry = new ConvexGeometry(points)
  } catch {
    return 0
  }
  const pos = geometry.attributes.position
  let total = 0
  for (let i = 0; i < pos.count; i += 3) {
    const ax = pos.getX(i),
      ay = pos.getY(i),
      az = pos.getZ(i),
      bx = pos.getX(i + 1),
      by = pos.getY(i + 1),
      bz = pos.getZ(i + 1),
      cx = pos.getX(i + 2),
      cy = pos.getY(i + 2),
      cz = pos.getZ(i + 2)
    total +=
      ax * (by * cz - bz * cy) +
      ay * (bz * cx - bx * cz) +
      az * (bx * cy - by * cx)
  }
  geometry.dispose()
  return Math.abs(total) / 6
}

/**
 * Analyse a saved clay work.
 * All lengths are in voxels of the 96^3 sculpt field; ratios are scale-free.
 * Returns null for an empty model.
 */
export function analyzeClay(model) {
  const { field } = upgrade(model)
  const plane = N * N
  const bottom = new Int16Array(plane).fill(N)
  const top = new Int16Array(plane).fill(-1)
  let count = 0,
    minX = N,
    maxX = -1,
    minY = N,
    maxY = -1,
    minZ = N,
    maxZ = -1,
    sumX = 0,
    sumY = 0,
    sumZ = 0
  const boundary = []

  for (let z = 0; z < N; z++)
    for (let y = 0; y < N; y++) {
      let k = y * N + z * plane
      for (let x = 0; x < N; x++, k++) {
        if (!(field[k] > 0)) continue
        count++
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
        if (z < minZ) minZ = z
        if (z > maxZ) maxZ = z
        sumX += x
        sumY += y
        sumZ += z
        const c = x + z * N
        if (y < bottom[c]) bottom[c] = y
        if (y > top[c]) top[c] = y
        if (
          !(field[k - 1] > 0) ||
          !(field[k + 1] > 0) ||
          !(field[k - N] > 0) ||
          !(field[k + N] > 0) ||
          !(field[k - plane] > 0) ||
          !(field[k + plane] > 0)
        )
          boundary.push(new T.Vector3(x, y, z))
      }
    }

  if (!count) return null

  const width = maxX - minX + 1,
    height = maxY - minY + 1,
    depth = maxZ - minZ + 1
  const mass = count * CLAY_DENSITY

  let footprint = 0,
    contact = 0,
    baseX = 0,
    baseZ = 0,
    baseMinX = N,
    baseMaxX = -1,
    baseMinZ = N,
    baseMaxZ = -1
  const band = Math.max(1, Math.round(height * 0.06))
  for (let z = 0; z < N; z++)
    for (let x = 0; x < N; x++) {
      const c = x + z * N
      if (top[c] < 0) continue
      footprint++
      if (bottom[c] - minY < band) {
        contact++
        baseX += x
        baseZ += z
        if (x < baseMinX) baseMinX = x
        if (x > baseMaxX) baseMaxX = x
        if (z < baseMinZ) baseMinZ = z
        if (z > baseMaxZ) baseMaxZ = z
      }
    }

  const hull = hullVolume(boundary)
  const buoyancy = hull / mass
  const fill = count / (width * height * depth)
  const baseSpanX = baseMaxX - baseMinX + 1,
    baseSpanZ = baseMaxZ - baseMinZ + 1,
    baseSpan = Math.max(1, Math.min(baseSpanX, baseSpanZ))
  const contactRatio = footprint ? contact / footprint : 0
  const comX = sumX / count,
    comY = sumY / count,
    comZ = sumZ / count
  const baseCenterX = contact ? baseX / contact : comX,
    baseCenterZ = contact ? baseZ / contact : comZ
  const offset =
    contact > 0
      ? Math.hypot(comX - baseCenterX, comZ - baseCenterZ) / (baseSpan / 2)
      : 1
  const comHeight = (comY - minY) / height
  const slender = height / baseSpan
  const windArea = Math.max(width * height, depth * height)
  const wind = windArea ** 1.5 / mass

  const stats = {
    version: 1,
    volume: count,
    width,
    height,
    depth,
    mass,
    fill,
    hull,
    buoyancy,
    footprint,
    contactRatio,
    offset,
    comHeight,
    slender,
    windArea,
    wind,
  }
  stats.pass = {
    float: buoyancy >= FLOAT_LINE,
    stable:
      contact > 0 &&
      contactRatio >= CONTACT_LINE &&
      offset <= OFFSET_LINE &&
      slender <= SLENDER_LINE &&
      comHeight <= COM_LINE,
    wind: wind >= WIND_LINE,
  }
  return stats
}

// A small, serialisable digest stored next to a work.
export function digest(stats) {
  if (!stats) return null
  return {
    version: stats.version,
    mass: Math.round(stats.mass),
    buoyancy: +stats.buoyancy.toFixed(2),
    contact: Math.round(stats.contactRatio * 100),
    offset: Math.round(stats.offset * 100),
    slender: +stats.slender.toFixed(2),
    comHeight: Math.round(stats.comHeight * 100),
    wind: +stats.wind.toFixed(2),
    pass: { ...stats.pass },
  }
}

// Human-readable lines used by the trial card.
export function describe(stats) {
  if (!stats)
    return [
      '这件作品还是空的，放不进试炼台。',
      '先回陶轮捏一个形状再保存。',
      ' '
    ]
  const pct = (v) => Math.round(clamp(v) * 100) + '%'
  return [
    `浮力 ${stats.buoyancy.toFixed(2)}×（需要 ${FLOAT_LINE}×）`,
    `稳重：接地 ${pct(stats.contactRatio)} / 重心偏移 ${Math.round(stats.offset * 100)}% / 高宽比 ${stats.slender.toFixed(2)}`,
    `受风 ${stats.wind.toFixed(2)}×（需要 ${WIND_LINE.toFixed(1)}×）`,
  ]
}
