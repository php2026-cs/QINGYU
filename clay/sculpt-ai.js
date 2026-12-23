// Rich AI-clay generation and visual feedback. The generator can return named,
// shaped and rotated clay parts plus a bounded list of tool strokes. Before a
// draft is offered to the player, the same model reviews rendered nine-view and
// close-up sheets plus a numbered segmentation map, up to the configured rounds.
// Browser-only helpers live below the pure model helpers in sculpt.js.
import * as T from 'three'
import { brush, N, plane, geometry as clayGeometry } from './clay.js'
import { requestModel, settings } from './deepseek.js'
import {
  applyEdits,
  buildSculpt,
  inspectSculpt,
  partNames,
  sculptQuality,
  solidPass,
  validSculpt,
  validateStrokes,
  visualPass,
  visualScore,
  voxelizeSculpt,
} from './sculpt.js'

const SKILLS_KEY = 'whale-skills-v1'
const SCULPT_SYSTEM_PROMPT =
  '你是在线运行的DeepSeek，也是梦屿造物小屋的大肥鱼。不要声称离线。你可以真正生成黏土模型。只输出JSON对象，字段reply为中文回复，name为作品名，parts为数组或null。partNames为与parts顺序对应的中文语义部件名，例如头部、左眼、右眼、裙子。新增字段strokes为完整塑形步骤数组（普通聊天为空）。每步格式 {"tool":"添泥","p":[0,0,0],"normal":[0,0,1],"radius":0.12,"power":0.7,"color":"#d9b8a0","mirror":false}。工具可选添泥、削减、拉伸、按压、刻线、切平、平滑、上色。p为归一化三维位置，normal为切平方向，radius为0.04至0.38，power为0.15至1，mirror沿X镜像。先构造主体，再用局部工具刻画细节，最多48步。修改作品时返回完整parts及完整strokes，保留不变步骤。普通聊天parts=null；要求制作或修改作品时必须输出完整parts。每个部件是[x,y,z,rx,ry,rz,颜色]，默认表示椭球，也可扩展为[x,y,z,rx,ry,rz,颜色,shape,[绕X角度,绕Y角度,绕Z角度]]，角度为度，shape可为ellipsoid、box（圆角盒）、cylinder、cone、ring。环形的Y为厚度轴。独立部件可以旋转，眼睛、嘴、围巾等优先用独立形体，中心坐标绝对值小于0.86，半径0.03至0.89，颜色为#RRGGBB。最多40个部件。Y向上，Z向前，X左右。尽量使部件相互连接，中心加半径不要超出0.92。用多个小椭球构造弯曲尾巴、耳朵、五官、四肢等。动物和卡通角色优先使用清晰独立的小眼球、鼻嘴部件，眼睛应露出表面，禁止用大面积红色覆盖面部或用刻线堆砌五官。不要输出代码或虚构操作。修改时保留未要求修改的部件，输出完整新模型。例：红苹果 parts=[[0,0,0,0.43,0.42,0.43,"#d83f57"],[0,0.43,0,0.045,0.15,0.045,"#795032"]]。'

const REVIEW_PROMPT =
  '你是严格的玩具雕塑质检师。最后三张图依次为实际成品九视角总览、六张局部特写、三个编号分割投影（颜色仅用于区分部件，不是真实颜色；灰色为无法归属的塑形区域），之前如有图片是参考图。需求：'
const REVIEW_PROMPT_TAIL =
  '。几何检测：'
const REVIEW_MIDDLE =
  '。单体黏土角色必须只有一个连通实体，耳朵、眼睛、手脚、鞋子必须与主体真实相交，不能仅在投影中接触。若components大于1，必须优先修复悬空结构，禁止返回parts=null。先列出每处缺陷的视角、部位、原因和修复动作，结合局部特写辨别真实色斑、遮挡和穿插；按部件编号（从0开始）定位，优先保留无缺陷部件。每轮先解决最严重的1至3个问题，再处理装饰细节。重点检查眼睛是否清楚且成对、嘴鼻是否自然、是否有恐怖的红色糊块、破碎色斑、穿插、突兀凸起、五官遮挡、左右不协调及背侧缺陷。对非人脸物体按其真实结构评价，不强加五官。按视角定位缺陷，优先用少量明确的实体部件制作五官，避免大范围上色、过度刻线及削减。若存在严重问题必须提出修复方案，不要仅因连通就判定合格。输出JSON，reply为缺陷与修复理由，parts及strokes为完整修复方案；仅在各角度均满意时parts=null，并给出approved=true及scores对象（identity,proportion,face,surface,color,allAngles六项0至10分）；否则approved=false。优先局部编辑：parts=null且edits=[{index:部件编号,part:完整替换部件数组,name:部件名称}]，最多8项；需要增删部件或调整塑形步骤才返回完整parts与strokes。'
const COMPARE_PROMPT =
  '独立质检：最后四张图依次为旧版总览、旧版特写、新版总览、新版特写；之前如有图片是参考图。需求：'
const COMPARE_TAIL =
  '。对两版分别按identity（物体辨识）、proportion（比例）、face（五官或关键结构）、surface（表面完整）、color（配色）、allAngles（各角度一致性）打0至10分。严重面部变形、色块遮挡、破碎表面必须扣分。输出JSON：reply为具体比较理由，before和after为上述六项数值对象，accept为是否确实改善且没有新增严重缺陷，parts=null。'

export function imageBlocks(text, images = []) {
  return images.length
    ? [
        { type: 'text', text },
        ...images.map((url) => ({
          type: 'image_url',
          image_url: { url, detail: 'high' },
        })),
      ]
    : text
}

export async function loadReferenceImage(file) {
  if (
    !file ||
    !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw Error('请选择12MB以内的 JPG、PNG、WebP 或 GIF')
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, 1024 / Math.max(img.width, img.height)),
      canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.9)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function rememberedSculpts() {
  try {
    if (typeof localStorage === 'undefined') return []
    const list = JSON.parse(localStorage.getItem(SKILLS_KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function rememberSculpt(plan) {
  if (!plan || !validSculpt(plan.parts)) return null
  const entry = {
    name: typeof plan.name === 'string' ? plan.name.slice(0, 60) : 'AI 作品',
    parts: structuredClone(plan.parts),
    strokes: structuredClone(plan.strokes || []),
    time: Date.now(),
  }
  const skills = rememberedSculpts()
  const next = [entry, ...skills.filter((x) => x.name !== entry.name)].slice(0, 12)
  try {
    localStorage.setItem(SKILLS_KEY, JSON.stringify(next))
  } catch {}
  return entry
}

// The model may answer with objects or with short forms. This mirrors the
// earlier AI-clay normalizer: validate/limit parts, fit the whole plan inside
// the wheel by uniform scale, remap strokes with the same transform, and keep
// semantic names aligned with the parts.
function normalizeSculptResult(result) {
  if (typeof result.reply !== 'string') throw Error('缺少回复')
  if (result.parts != null) {
    const input = result.parts
    if (!Array.isArray(input)) throw Error('建模数据不是数组')
    let parts = []
    for (let part of input.slice(0, 40)) {
      if (!Array.isArray(part) && part && typeof part === 'object') {
        part =
          Array.isArray(part.center) && Array.isArray(part.radii)
            ? [...part.center, ...part.radii, part.color]
            : [part.x, part.y, part.z, part.rx, part.ry, part.rz, part.color]
      }
      if (!Array.isArray(part) || part.length < 7) continue
      const numbers = part.slice(0, 6).map(Number)
      if (!numbers.every(Number.isFinite)) continue
      let color = String(part[6]).trim()
      if (/^#[0-9a-f]{3}$/i.test(color))
        color =
          '#' +
          color
            .slice(1)
            .split('')
            .map((c) => c + c)
            .join('')
      if (/^[0-9a-f]{6}$/i.test(color)) color = '#' + color
      if (!/^#[0-9a-f]{6}$/i.test(color)) color = '#d9b8a0'
      parts.push([
        ...numbers.slice(0, 3),
        ...numbers.slice(3).map(Math.abs),
        color,
        ['ellipsoid', 'box', 'cylinder', 'cone', 'ring'].includes(part[7])
          ? part[7]
          : 'ellipsoid',
        Array.isArray(part[8]) &&
        part[8].length === 3 &&
        part[8].every(Number.isFinite)
          ? part[8].map((v) => Math.max(-360, Math.min(360, v)))
          : [0, 0, 0],
      ])
    }
    if (!parts.length) throw Error('没有可识别的黏土部件')
    const bounds = [0, 1, 2].map((i) => [
      Math.min(...parts.map((p) => p[i] - p[i + 3])),
      Math.max(...parts.map((p) => p[i] + p[i + 3])),
    ])
    const fits = bounds.every((b) => b[0] >= -0.88 && b[1] <= 0.88)
    const scale = fits
      ? 1
      : Math.min(
          1,
          1.76 / Math.max(0.01, ...bounds.map((b) => b[1] - b[0])),
        )
    const offset = bounds.map((b) => (fits ? 0 : (b[0] + b[1]) / 2))
    result.parts = parts.map((p) => [
      ...p
        .slice(0, 3)
        .map((v, i) =>
          Math.max(-0.85, Math.min(0.85, (v - offset[i]) * scale)),
        ),
      ...p.slice(3, 6).map((v) => Math.max(0.03, Math.min(0.89, v * scale))),
      p[6],
      p[7],
      p[8],
    ])
    if (!validSculpt(result.parts)) throw Error('建模数据修复失败')
    result.partNames = partNames(result.partNames, result.parts)
    result.strokes = validateStrokes(result.strokes).map((st) => ({
      ...st,
      p: st.p.map((v, i) =>
        Math.max(-0.9, Math.min(0.9, (v - offset[i]) * scale)),
      ),
      radius: Math.max(0.04, Math.min(0.38, st.radius * scale)),
    }))
  }
  return result
}

async function sculptCloud(
  q,
  { history = [], works = [], likes = [], test = false, images = [], draft = null } = {},
) {
  const preference = settings()
  const skills = rememberedSculpts()
  const system =
    SCULPT_SYSTEM_PROMPT +
    (preference.memory
      ? ' 用户作品与喜好：' +
        JSON.stringify({ works, likes, approvedSkills: skills.slice(0, 2) })
      : '') +
    (!test && draft
      ? ' 当前可修改的作品：' +
        JSON.stringify({
          name: draft.name,
          parts: draft.parts,
          partNames: draft.partNames,
          strokes: draft.strokes,
        })
      : '')
  const messages = [{ role: 'system', content: system }]
  if (preference.memory && !test)
    for (const [user, answer] of history) {
      messages.push({ role: 'user', content: user })
      if (answer)
        messages.push({
          role: 'assistant',
          content: String(answer).replace(/^云端 · /, ''),
        })
    }
  messages.push({ role: 'user', content: imageBlocks(q, images) })
  const result = await requestModel(messages, { maxTokens: 6500, timeout: 65000 })
  return result.parts != null ? normalizeSculptResult(result) : result
}

export async function generateSculpt({
  q,
  history = [],
  works = [],
  likes = [],
  reference = '',
  draft = null,
}) {
  return sculptCloud(q, {
    history,
    works,
    likes,
    test: false,
    images: reference ? [reference] : [],
    draft,
  })
}

function paintViews(model, detail = false) {
  const modelGeometry = clayGeometry(model)
  let renderer, material
  try {
    modelGeometry.computeBoundingBox()
    const bounds = modelGeometry.boundingBox
    if (bounds.isEmpty()) throw Error('空模型')
    const center = bounds.getCenter(new T.Vector3()),
      size = bounds.getSize(new T.Vector3()),
      span = Math.max(size.x, size.y, size.z, 0.1)
    renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(1)
    renderer.setSize(448, 448)
    const scene = new T.Scene()
    scene.background = new T.Color(0xece8e3)
    material = new T.MeshStandardMaterial({ vertexColors: true })
    scene.add(new T.Mesh(modelGeometry, material))
    for (const [x, y, z, power] of [
      [3, 5, 4, 1.7],
      [-3, 2, -4, 0.8],
    ]) {
      const light = new T.DirectionalLight(0xffffff, power)
      light.position.set(x, y, z)
      scene.add(light)
    }
    scene.add(new T.HemisphereLight(0xffffff, 0xb7b4c8, 1.5))
    const camera = new T.PerspectiveCamera(35, 1, 0.005, 30),
      sheet = document.createElement('canvas'),
      tile = 448,
      stride = 482
    const angles = detail
      ? [
          ['UPPER FRONT +Z', 0, 0, 1, 0.72],
          ['UPPER RIGHT +X', 1, 0, 0, 0.72],
          ['UPPER LEFT -X', -1, 0, 0, 0.72],
          ['LOWER FRONT +Z', 0, 0, 1, 0.28],
          ['LOWER RIGHT +X', 1, 0, 0, 0.28],
          ['LOWER LEFT -X', -1, 0, 0, 0.28],
        ]
      : [
          ['FRONT +Z', 0, 0, 1],
          ['RIGHT +X', 1, 0, 0],
          ['BACK -Z', 0, 0, -1],
          ['LEFT -X', -1, 0, 0],
          ['TOP +Y', 0, 1, 0.001],
          ['FRONT RIGHT', 1, 0.3, 1],
          ['FRONT LEFT', -1, 0.3, 1],
          ['BACK RIGHT', 1, 0.3, -1],
          ['BOTTOM', 0, -1, 0.001],
        ]
    sheet.width = tile * 3
    sheet.height = stride * Math.ceil(angles.length / 3)
    const ctx = sheet.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, sheet.width, sheet.height)
    for (let i = 0; i < angles.length; i++) {
      const [label, x, y, z, fraction] = angles[i],
        dir = new T.Vector3(x, y, z).normalize(),
        target = center.clone()
      if (detail) target.y = bounds.min.y + size.y * fraction
      const distance = detail ? Math.max(span * 1.18, 0.15) : span * 2.3
      camera.position.copy(target).addScaledVector(dir, distance)
      camera.lookAt(target)
      renderer.render(scene, camera)
      const px = (i % 3) * tile,
        py = Math.floor(i / 3) * stride
      ctx.drawImage(renderer.domElement, px, py, tile, tile)
      ctx.fillStyle = '#222'
      ctx.font = '20px sans-serif'
      ctx.fillText(label, px + 10, py + tile + 24)
    }
    return sheet.toDataURL('image/jpeg', 0.88)
  } finally {
    modelGeometry.dispose()
    material?.dispose()
    renderer?.dispose()
    renderer?.forceContextLoss()
  }
}

function paintSegmentation(plan, model) {
  const ids = voxelizeSculpt(plan.parts, true).partIds,
    n = N,
    tile = 320,
    sheet = document.createElement('canvas')
  sheet.width = tile * 3
  sheet.height = tile + 36
  const ctx = sheet.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, sheet.width, sheet.height)
  const palette = plan.parts.map((_, i) => {
    const h = (i * 137.508) % 360,
      c = document.createElement('canvas').getContext('2d')
    c.fillStyle = 'hsl(' + h + ' 72% 58%)'
    c.fillRect(0, 0, 1, 1)
    return Array.from(c.getImageData(0, 0, 1, 1).data).slice(0, 3)
  })
  for (const [view, u, v, w] of [
    [0, 0, 1, 2],
    [1, 2, 1, 0],
    [2, 0, 2, 1],
  ]) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = n
    const c = canvas.getContext('2d'),
      image = c.createImageData(n, n),
      regions = new Map()
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        let id = -2
        for (let k = n - 1; k >= 0; k--) {
          const p = [0, 0, 0]
          p[u] = x
          p[v] = n - 1 - y
          p[w] = k
          const j = p[0] + p[1] * n + p[2] * plane
          if (model.field[j] > 0) {
            id = ids[j]
            break
          }
        }
        if (id === -2) continue
        const color = palette[id] || [130, 130, 130],
          i = (y * n + x) * 4
        image.data.set([...color, 255], i)
        if (id >= 0) {
          const r = regions.get(id) || [0, 0, 0]
          r[0] += x
          r[1] += y
          r[2]++
          regions.set(id, r)
        }
      }
    c.putImageData(image, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(canvas, view * tile, 0, tile, tile)
    ctx.font = 'bold 14px sans-serif'
    ctx.textAlign = 'center'
    for (const [id, [x, y, count]] of regions) {
      if (count < 3) continue
      const xx = view * tile + ((x / count) * tile) / n,
        yy = ((y / count) * tile) / n
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 3
      ctx.strokeText(String(id), xx, yy)
      ctx.fillStyle = '#111'
      ctx.fillText(String(id), xx, yy)
    }
    ctx.fillStyle = '#222'
    ctx.fillText(
      ['FRONT +Z', 'RIGHT +X', 'TOP +Y'][view],
      view * tile + tile / 2,
      tile + 23,
    )
  }
  return sheet.toDataURL('image/png')
}

export async function refineSculpt(
  request,
  plan,
  model,
  { reference = '', review = settings().review, rounds = settings().rounds } = {},
) {
  let best = {
      plan,
      model,
      report: inspectSculpt(model),
      visualStatus: 'unreviewed',
    },
    log = []
  if (!review || !best.report.voxels) return { ...best, log }
  const refs = reference ? [reference] : []
  let picture, closeup, segments
  try {
    picture = paintViews(model)
    closeup = paintViews(model, true)
    segments = paintSegmentation(plan, model)
  } catch {
    return { ...best, log }
  }
  for (let round = 0; round < rounds; round++) {
    try {
      const proposal = await sculptCloud(
        REVIEW_PROMPT +
          request +
          '。当前方案：' +
          JSON.stringify({
            parts: best.plan.parts,
            partNames: partNames(best.plan.partNames, best.plan.parts),
            strokes: best.plan.strokes,
            name: best.plan.name,
          }) +
          REVIEW_PROMPT_TAIL +
          JSON.stringify(best.report) +
          REVIEW_MIDDLE,
        {
          test: true,
          images: [...refs, picture, closeup, segments],
        },
      )
      best.visualStatus = 'rejected'
      if (!validSculpt(proposal.parts) && proposal.edits) {
        const patched = applyEdits(best.plan, proposal.edits)
        if (patched)
          Object.assign(proposal, patched, { reply: proposal.reply })
      }
      if (!validSculpt(proposal.parts)) {
        if (
          solidPass(best.report) &&
          proposal.approved === true &&
          visualPass(proposal.scores)
        ) {
          best.visualStatus = 'passed'
          log.push('第' + (round + 1) + '轮：视觉验收通过')
          break
        }
        log.push('第' + (round + 1) + '轮：未提供修复方案')
        continue
      }
      const candidate = buildSculpt(proposal.parts, proposal.strokes),
        report = inspectSculpt(candidate)
      if (
        !report.voxels ||
        sculptQuality(report) < sculptQuality(best.report) - 0.025 ||
        report.voxels < best.report.voxels * 0.35 ||
        report.voxels > best.report.voxels * 2.5
      ) {
        log.push('第' + (round + 1) + '轮：几何检查未通过')
        continue
      }
      const next = paintViews(candidate),
        nextClose = paintViews(candidate, true)
      const verdict = await sculptCloud(
        COMPARE_PROMPT +
          request +
          COMPARE_TAIL,
        {
          test: true,
          images: [...refs, picture, closeup, next, nextClose],
        },
      )
      const oldScore = visualScore(verdict.before),
        newScore = visualScore(verdict.after)
      if (
        (solidPass(report) && !solidPass(best.report)) ||
        (verdict.accept === true &&
          oldScore !== null &&
          newScore !== null &&
          newScore > oldScore + 0.15 &&
          report.components <= best.report.components)
      ) {
        const nextPlan = {
          ...proposal,
          name: proposal.name || best.plan.name,
          strokes: proposal.strokes || [],
        }
        best = {
          plan: nextPlan,
          model: candidate,
          report,
          visualStatus: 'rejected',
          changed: true,
        }
        picture = next
        closeup = nextClose
        segments = paintSegmentation(nextPlan, candidate)
        log.push(
          '第' +
            (round + 1) +
            '轮：' +
            (oldScore === null ? '未评分' : oldScore.toFixed(1)) +
            '→' +
            (newScore === null ? '未评分' : newScore.toFixed(1)),
        )
        if (
          solidPass(report) &&
          verdict.accept === true &&
          visualPass(verdict.after, 8.8)
        ) {
          best.visualStatus = 'passed'
          break
        }
      } else log.push('第' + (round + 1) + '轮：保留较优旧版')
    } catch (error) {
      log.push('第' + (round + 1) + '轮审查中断：' + (error?.message || '未知错误'))
      break
    }
  }
  best.log = log
  return best
}

// Replay the build for the player: first grow the named parts, then show the
// bounded sculpt strokes one at a time. This is a demonstration of the existing
// draft, not a new model and not persisted.
export function replaySculpt(panel, plan) {
  if (!panel || !plan || !validSculpt(plan.parts)) return
  const parts = structuredClone(plan.parts),
    strokes = validateStrokes(plan.strokes),
    box = document.createElement('div')
  box.style.cssText = 'position:relative;height:260px;min-height:180px'
  const label = document.createElement('p')
  label.textContent = '正在制作主体…'
  panel.querySelector('#whale-replay-box')?.remove()
  const wrap = document.createElement('section')
  wrap.id = 'whale-replay-box'
  wrap.append(label, box)
  panel.querySelector('#demo')?.after(wrap)
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.setSize(Math.max(220, box.clientWidth), 260)
  box.append(renderer.domElement)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(
      38,
      renderer.domElement.width / renderer.domElement.height,
      0.1,
      12,
    )
  camera.position.set(2.5, 1.6, 3.4)
  camera.lookAt(0, 0, 0)
  const light = new T.DirectionalLight(0xffe8dd, 2.25)
  light.position.set(2, 5, 4)
  scene.add(
    light,
    new T.HemisphereLight(0xffffff, 0xffe0de, 1.86),
  )
  const material = new T.MeshStandardMaterial({ vertexColors: true }),
    object = new T.Mesh(new T.BufferGeometry(), material)
  scene.add(object)
  let step = 0,
    model = null,
    timer
  const stop = () => {
    clearTimeout(timer)
    object.geometry.dispose()
    material.dispose()
    renderer.dispose()
    renderer.forceContextLoss?.()
    observer.disconnect()
  }
  const observer = new MutationObserver(() => {
    if (!wrap.isConnected || !panel.open) stop()
  })
  observer.observe(panel, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['open'],
  })
  function tick() {
    if (!wrap.isConnected || !panel.open) {
      stop()
      return
    }
    try {
      if (step < parts.length) {
        const count = Math.min(
          parts.length,
          step + Math.max(1, Math.ceil(parts.length / 12)),
        )
        model = voxelizeSculpt(parts.slice(0, count))
        step = count
        label.textContent = '搭建主体 ' + step + '/' + parts.length
      } else if (step < parts.length + strokes.length) {
        const st = strokes[step - parts.length]
        brush(
          model,
          new T.Vector3(...st.p),
          new T.Vector3(...st.normal),
          st.tool,
          st.radius,
          st.power,
          st.color,
          st.mirror,
        )
        step++
        label.textContent =
          '塑形 ' + (step - parts.length) + '/' + strokes.length + ' · ' + st.tool
      } else {
        label.textContent = '制作完成 · 可接手编辑'
        return
      }
      object.geometry.dispose()
      object.geometry = clayGeometry(model)
      object.rotation.y = step * 0.08
      renderer.render(scene, camera)
      timer = setTimeout(tick, step < parts.length ? 280 : 160)
    } catch (error) {
      label.textContent = '演示失败：' + error.message
      stop()
    }
  }
  tick()
}
