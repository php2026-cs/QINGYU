// 图片/抠图管线。上半部分是无 DOM 依赖的像素函数，Node 测试直接调用；
// 下半部分封装浏览器解码、Canvas 画笔与贴图 Blob 生成。

export const IMAGE_LIMITS = Object.freeze({
  bytes: 12 * 1024 * 1024,
  sourceEdge: 4096,
  workEdge: 1024,
  textureEdge: 768,
  thumbEdge: 160,
  alphaVisible: 16,
})

export const ACCEPTED_IMAGE_TYPES = Object.freeze([
  'image/png',
  'image/jpeg',
  'image/webp',
])

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const hex2 = (v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')
const rgbHex = (r, g, b) => '#' + hex2(r) + hex2(g) + hex2(b)
const rowAt = (index, width) => Math.floor(index / width)

function colorDistance(a, b) {
  const dr = a.r - b.r,
    dg = a.g - b.g,
    db = a.b - b.b
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

export function hasAlphaChannel(data) {
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true
  return false
}

export function alphaBounds(data, width, height, threshold = 16) {
  let minX = width,
    minY = height,
    maxX = -1,
    maxY = -1
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (data[(x + y * width) * 4 + 3] <= threshold) continue
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  if (maxX < 0) return null
  return { minX, minY, maxX, maxY, width: maxX - minX + 1, height: maxY - minY + 1 }
}

export function estimateBackground(data, width, height) {
  const buckets = new Map()
  const add = (x, y) => {
    const i = (x + y * width) * 4
    if (data[i + 3] <= 16) return
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4)
    let bucket = buckets.get(key)
    if (!bucket) buckets.set(key, (bucket = { n: 0, r: 0, g: 0, b: 0 }))
    bucket.n++
    bucket.r += data[i]
    bucket.g += data[i + 1]
    bucket.b += data[i + 2]
  }
  for (let x = 0; x < width; x++) {
    add(x, 0)
    add(x, height - 1)
  }
  for (let y = 1; y < height - 1; y++) {
    add(0, y)
    add(width - 1, y)
  }
  let best = null
  for (const bucket of buckets.values())
    if (!best || bucket.n > best.n) best = bucket
  if (!best) return { r: 255, g: 255, b: 255, hex: '#ffffff' }
  const r = best.r / best.n,
    g = best.g / best.n,
    b = best.b / best.n
  return { r, g, b, hex: rgbHex(r, g, b) }
}

/**
 * 从四边向内做颜色连通的洪水填充。只有与边框连通的背景会被移除，物体内部
 * 与背景同色的封闭区域不受影响。RGB 保持不变，只改 alpha。
 */
export function removeBackground(data, width, height, tolerance = 40, background) {
  const bg = background || estimateBackground(data, width, height),
    limit = clamp(Number(tolerance) || 0, 0, 200),
    total = width * height,
    seen = new Uint8Array(total),
    queue = new Int32Array(total)
  let head = 0,
    tail = 0
  const match = (x, y) => {
    const i = (x + y * width) * 4
    if (data[i + 3] <= 16) return false
    return (
      colorDistance(
        { r: data[i], g: data[i + 1], b: data[i + 2] },
        bg,
      ) <= limit
    )
  }
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return
    const idx = x + y * width
    if (seen[idx] || !match(x, y)) return
    seen[idx] = 1
    queue[tail++] = idx
  }
  for (let x = 0; x < width; x++) {
    push(x, 0)
    push(x, height - 1)
  }
  for (let y = 1; y < height - 1; y++) {
    push(0, y)
    push(width - 1, y)
  }
  let removed = 0
  while (head < tail) {
    const idx = queue[head++],
      x = idx % width,
      y = rowAt(idx, width)
    data[idx * 4 + 3] = 0
    removed++
    push(x - 1, y)
    push(x + 1, y)
    push(x, y - 1)
    push(x, y + 1)
  }
  return { removed, background: { ...bg } }
}

export function applyBrush(data, original, width, height, x, y, radius, mode) {
  if (!(radius > 0)) return 0
  const cx = Math.round(x),
    cy = Math.round(y),
    r = Math.ceil(radius),
    r2 = radius * radius
  let changed = 0
  for (let py = Math.max(0, cy - r); py <= Math.min(height - 1, cy + r); py++)
    for (let px = Math.max(0, cx - r); px <= Math.min(width - 1, cx + r); px++) {
      const dx = px - cx,
        dy = py - cy
      if (dx * dx + dy * dy > r2) continue
      const i = (px + py * width) * 4 + 3
      const next = mode === 'restore' ? original[i] : 0
      if (data[i] !== next) {
        data[i] = next
        changed++
      }
    }
  return changed
}

export function strokeBrush(
  data,
  original,
  width,
  height,
  from,
  to,
  radius,
  mode,
) {
  const dx = to.x - from.x,
    dy = to.y - from.y,
    distance = Math.hypot(dx, dy),
    steps = Math.max(1, Math.ceil(distance / Math.max(1, radius * 0.45)))
  let changed = 0
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    changed += applyBrush(
      data,
      original,
      width,
      height,
      from.x + dx * t,
      from.y + dy * t,
      radius,
      mode,
    )
  }
  return changed
}

export function cropToBounds(data, width, height, padding = 2) {
  const bounds = alphaBounds(data, width, height)
  if (!bounds) return null
  const x0 = Math.max(0, bounds.minX - padding),
    y0 = Math.max(0, bounds.minY - padding),
    x1 = Math.min(width - 1, bounds.maxX + padding),
    y1 = Math.min(height - 1, bounds.maxY + padding),
    w = x1 - x0 + 1,
    h = y1 - y0 + 1,
    out = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    out.set(
      data.subarray(((y + y0) * width + x0) * 4, ((y + y0) * width + x1 + 1) * 4),
      y * w * 4,
    )
  return { data: out, width: w, height: h, x: x0, y: y0, bounds }
}

export function computeFeatures(data, width, height) {
  const total = width * height
  let visible = 0,
    transparent = 0,
    sr = 0,
    sg = 0,
    sb = 0
  const buckets = new Map()
  for (let i = 0, p = 0; i < total; i++, p += 4) {
    const a = data[p + 3]
    if (a <= 16) {
      transparent++
      continue
    }
    visible++
    const r = data[p],
      g = data[p + 1],
      b = data[p + 2]
    sr += r
    sg += g
    sb += b
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    let bucket = buckets.get(key)
    if (!bucket) buckets.set(key, (bucket = { n: 0, r: 0, g: 0, b: 0 }))
    bucket.n++
    bucket.r += r
    bucket.g += g
    bucket.b += b
  }
  if (!visible) return null
  const palette = [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, 4)
    .map((bucket) => rgbHex(bucket.r / bucket.n, bucket.g / bucket.n, bucket.b / bucket.n))
  return {
    width,
    height,
    aspect: width / height,
    transparentRatio: transparent / total,
    averageColor: rgbHex(sr / visible, sg / visible, sb / visible),
    palette,
  }
}

// ---------------------------------------------------------------------------
// Browser helpers

function canvasOf(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function contextOf(canvas) {
  return canvas.getContext('2d', { willReadFrequently: true })
}

async function blobToImage(blob) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' })
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close?.() }
    } catch {}
  }
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise((resolve, reject) => {
      img.onload = resolve
      img.onerror = () => reject(new Error('image decode failed'))
      img.src = url
    })
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} }
  } finally {
    // revoke after decode is fine; the img keeps its decoded bitmap alive.
    URL.revokeObjectURL(url)
  }
}

export async function decodeImageFile(file) {
  if (!file || typeof file !== 'object')
    throw new Error('请选择一张图片')
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type))
    throw new Error('请选择 PNG、JPEG 或 WebP 位图（第一版不支持 SVG）')
  if (file.size > IMAGE_LIMITS.bytes)
    throw new Error('图片文件超过 12MB，请压缩后再试')
  let decoded
  try {
    decoded = await blobToImage(file)
  } catch {
    throw new Error('图片解码失败，请换一张图片再试')
  }
  if (
    decoded.width > IMAGE_LIMITS.sourceEdge ||
    decoded.height > IMAGE_LIMITS.sourceEdge
  ) {
    decoded.close()
    throw new Error('图片单边超过 4096 像素，请先缩小后再试')
  }
  const sourceWidth = decoded.width,
    sourceHeight = decoded.height
  const scale = Math.min(1, IMAGE_LIMITS.workEdge / Math.max(decoded.width, decoded.height)),
    width = Math.max(1, Math.round(decoded.width * scale)),
    height = Math.max(1, Math.round(decoded.height * scale)),
    canvas = canvasOf(width, height),
    ctx = contextOf(canvas)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(decoded.image, 0, 0, width, height)
  decoded.close()
  const imageData = ctx.getImageData(0, 0, width, height),
    data = new Uint8ClampedArray(imageData.data),
    original = new Uint8ClampedArray(data),
    alpha = hasAlphaChannel(data),
    background = alpha ? null : estimateBackground(data, width, height)
  return {
    width,
    height,
    data,
    original,
    hasAlpha: alpha,
    background,
    sourceWidth,
    sourceHeight,
  }
}

export function initialCutout(decoded, tolerance = 40) {
  const data = new Uint8ClampedArray(decoded.original)
  if (decoded.hasAlpha) return { data, removed: 0, background: null }
  const result = removeBackground(
    data,
    decoded.width,
    decoded.height,
    tolerance,
    decoded.background,
  )
  return { data, removed: result.removed, background: result.background }
}

export async function buildCutoutAsset(data, width, height) {
  const crop = cropToBounds(data, width, height, 2)
  if (!crop) throw new Error('抠图后没有可见内容，请恢复至少一部分再继续')
  const full = canvasOf(crop.width, crop.height),
    fullCtx = contextOf(full)
  fullCtx.putImageData(new ImageData(crop.data, crop.width, crop.height), 0, 0)
  const scale = Math.min(
      1,
      IMAGE_LIMITS.textureEdge / Math.max(crop.width, crop.height),
    ),
    finalWidth = Math.max(1, Math.round(crop.width * scale)),
    finalHeight = Math.max(1, Math.round(crop.height * scale)),
    finalCanvas = canvasOf(finalWidth, finalHeight),
    finalCtx = contextOf(finalCanvas)
  finalCtx.imageSmoothingEnabled = true
  finalCtx.imageSmoothingQuality = 'high'
  finalCtx.drawImage(full, 0, 0, finalWidth, finalHeight)
  const finalData = finalCtx.getImageData(0, 0, finalWidth, finalHeight).data
  const alpha = new Uint8Array(finalWidth * finalHeight)
  for (let i = 0; i < alpha.length; i++) alpha[i] = finalData[i * 4 + 3]
  const blob = await new Promise((resolve, reject) => {
    finalCanvas.toBlob(
      (value) => (value ? resolve(value) : reject(new Error('无法生成透明贴图'))),
      'image/png',
    )
  })
  const thumbScale = Math.min(
      1,
      IMAGE_LIMITS.thumbEdge / Math.max(finalWidth, finalHeight),
    ),
    thumbW = Math.max(1, Math.round(finalWidth * thumbScale)),
    thumbH = Math.max(1, Math.round(finalHeight * thumbScale)),
    thumbCanvas = canvasOf(thumbW, thumbH)
  contextOf(thumbCanvas).drawImage(finalCanvas, 0, 0, thumbW, thumbH)
  const thumbnail = thumbCanvas.toDataURL('image/png')
  const features = computeFeatures(finalData, finalWidth, finalHeight)
  if (!features) throw new Error('抠图后没有可见内容，请恢复至少一部分再继续')
  return {
    blob,
    thumbnail,
    width: finalWidth,
    height: finalHeight,
    alpha,
    features,
    sourceCrop: { x: crop.x, y: crop.y, width: crop.width, height: crop.height },
  }
}

export async function loadCutoutCanvas(blob) {
  const decoded = await blobToImage(blob)
  const width = decoded.width,
    height = decoded.height,
    canvas = canvasOf(width, height),
    ctx = contextOf(canvas)
  ctx.drawImage(decoded.image, 0, 0)
  const pixels = ctx.getImageData(0, 0, width, height).data,
    alpha = new Uint8Array(width * height)
  for (let i = 0; i < alpha.length; i++) alpha[i] = pixels[i * 4 + 3]
  decoded.close()
  return { canvas, width, height, alpha }
}
