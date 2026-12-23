import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  validateEnvelope,
  validateIdentity,
  validateRequest,
  validateSpell,
  localTemplate,
  summarizeSpell,
  coverageLabel,
  lengthOf,
} from './dianjing-spell.js'
import { createRuntime, USE_DEBOUNCE } from './dianjing-runtime.js'
import {
  alphaBounds,
  applyBrush,
  computeFeatures,
  cropToBounds,
  decodeImageFile,
  estimateBackground,
  hasAlphaChannel,
  removeBackground,
  strokeBrush,
} from './dianjing-image.js'
import { dianjingAssistant } from './server-dianjing.js'

const glow = (intensity = 0.8, fade = 1, color = '#ffd88a') => ({
  type: 'glow',
  ...(color ? { color } : {}),
  intensity,
  fade,
})
const validSpell = (rules = [{ when: { type: 'onUse' }, then: [glow()] }]) => ({
  version: 1,
  rules,
})
const validEnvelope = (patch = {}) => ({
  reply: '我会陪着你。',
  coverage: 'full',
  limitations: '',
  spell: validSpell(),
  ...patch,
})

test('coverage 是结构化诚实度：full/partial 要有术式，none 必须 spell:null', () => {
  assert.equal(coverageLabel('full'), '完整术式')
  assert.equal(coverageLabel('partial'), '只实现了一部分')
  assert.equal(coverageLabel('none'), '无能为力')
  assert(validateEnvelope(validEnvelope()).ok)
  const fullWithoutLimitations = validateEnvelope({
    reply: '我会陪着你。',
    coverage: 'full',
    spell: validSpell(),
  })
  assert(fullWithoutLimitations.ok)
  assert.equal(fullWithoutLimitations.value.limitations, '')
  assert.equal(
    validateEnvelope({
      reply: '我会陪着你。',
      coverage: 'partial',
      spell: validSpell(),
    }).ok,
    false,
  )
  assert(validateEnvelope(validEnvelope({ coverage: 'partial', limitations: '不能改桥' })).ok)
  assert(validateEnvelope(validEnvelope({ coverage: 'partial', limitations: '' })).ok === false)
  assert(validateEnvelope(validEnvelope({ coverage: 'none', spell: null, limitations: '超出法库' })).ok)
  assert(validateEnvelope(validEnvelope({ coverage: 'none', spell: null, limitations: '' })).ok === false)
  assert(validateEnvelope(validEnvelope({ coverage: 'none', limitations: '超出法库' })).ok === false)
  assert(validateEnvelope(validEnvelope({ coverage: 'full', spell: null })).ok === false)
  assert(validateEnvelope(validEnvelope({ coverage: 'partial', spell: null, limitations: '缺' })).ok === false)
  assert(validateEnvelope(validEnvelope({ coverage: 'other' })).ok === false)
  assert(validateEnvelope(validEnvelope({ extra: true })).ok === false)
  assert(validateEnvelope(validEnvelope({ reply: '' })).ok === false)
  assert(validateEnvelope(validEnvelope({ reply: '字'.repeat(201) })).ok === false)
  assert(validateEnvelope(validEnvelope({ limitations: '字'.repeat(161) })).ok === false)
})

test('术式只接受白名单字段、枚举和限幅，全部有或全无', () => {
  assert(validateSpell(validSpell()).ok)
  const bads = [
    { version: 2, rules: validSpell().rules },
    { version: 1, rules: [] },
    { version: 1, rules: Array.from({ length: 7 }, () => ({ when: { type: 'onUse' }, then: [glow()] })) },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [glow(), glow(), glow(), glow()] }] },
    { version: 1, rules: [{ when: { type: 'unknown' }, then: [glow()] }] },
    { version: 1, rules: [{ when: { type: 'onUse', extra: 1 }, then: [glow()] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'eval', code: 'alert(1)' }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ ...glow(), extra: true }] }] },
    { version: 1, rules: [{ when: { type: 'enterRadius', radius: 0.9 }, then: [glow()] }] },
    { version: 1, rules: [{ when: { type: 'enterRadius', radius: 8.1 }, then: [glow()] }] },
    { version: 1, rules: [{ when: { type: 'leaveRadius', radius: '4' }, then: [glow()] }] },
    { version: 1, rules: [{ when: { type: 'everySeconds', seconds: 1.9 }, then: [glow()] }] },
    { version: 1, rules: [{ when: { type: 'everySeconds', seconds: 121 }, then: [glow()] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ ...glow(), intensity: 1.6 }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ ...glow(), fade: 0.01 }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ ...glow(), color: 'red' }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'pose', preset: 'dance', duration: 1, strength: 1 }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'particles', preset: 'stars', count: 25, duration: 1 }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'particles', preset: 'stars', count: 3.5, duration: 1 }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'sound', notes: [1, 8], gap: 0.1 }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'sound', notes: [], gap: 0.1 }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'say', text: '字'.repeat(25), seconds: 1 }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'follow', state: 'maybe' }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'follow', state: 'on', distance: 1.1 }] }] },
    { version: 1, rules: [{ when: { type: 'onSummon' }, then: [{ type: 'bless', kind: 'sprint', seconds: 3, cooldownSeconds: 30 }] }] },
    { version: 1, rules: [{ when: { type: 'enterRadius', radius: 4 }, then: [{ type: 'bless', kind: 'sprint', seconds: 3, cooldownSeconds: 30 }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'bless', kind: 'sprint', seconds: 5, cooldownSeconds: 30 }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'bless', kind: 'sprint', seconds: 3, cooldownSeconds: 29 }] }] },
    { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'bless', kind: 'flower', seconds: 3, cooldownSeconds: 30 }] }] },
  ]
  for (const bad of bads) assert.equal(validateSpell(bad).ok, false, JSON.stringify(bad))
})

test('名称、用途、请求和特征摘要边界', () => {
  assert(validateIdentity({ name: '守夜萤灯', purpose: '有人靠近时慢慢亮起来，大家走了就熄灭' }).ok)
  assert.equal(validateIdentity({ name: '', purpose: '靠近时发光' }).ok, false)
  assert.equal(validateIdentity({ name: '字'.repeat(13), purpose: '靠近时发光' }).ok, false)
  assert.equal(validateIdentity({ name: '灯', purpose: '发光' }).ok, false)
  assert.equal(validateIdentity({ name: '灯', purpose: '字'.repeat(121) }).ok, false)
  assert.equal(validateIdentity({ name: '<b>灯</b>', purpose: '靠近时发光' }).value.name, '<b>灯</b>')
  assert.equal(validateIdentity({ name: 'a\u202eb', purpose: '靠近时发光' }).value.name, 'ab')
  const features = {
    width: 256,
    height: 256,
    aspect: 1,
    transparentRatio: 0.5,
    averageColor: '#aabbcc',
    palette: ['#aabbcc', '#112233'],
  }
  assert(validateRequest({ name: '灯', purpose: '靠近时发光', features }).ok)
  assert.equal(validateRequest({ name: '灯', purpose: '靠近时发光', features, image: 'data:image/png;base64,AAAA' }).ok, false)
  assert.equal(validateRequest({ name: '灯', purpose: '靠近时发光', features: { ...features, width: 5000 } }).ok, false)
  assert.equal(validateRequest({ name: '灯', purpose: '靠近时发光', features: { ...features, palette: [] } }).ok, false)
  assert.equal(validateRequest({ name: '灯', purpose: '靠近时发光', features: { ...features, palette: ['red'] } }).ok, false)
  assert.equal(validateRequest({ name: '灯', purpose: '靠近时发光', features, previousSpell: { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'eval' }] }] } }).ok, false)
})

test('显形首次评估：初始视为半径外，已在圈内立刻进入，离开要进入过才触发', () => {
  const spell = validateSpell(
    validSpell([
      { when: { type: 'onSummon' }, then: [{ ...glow(), intensity: 0.3 }] },
      { when: { type: 'enterRadius', radius: 3 }, then: [{ ...glow(), intensity: 0.9 }] },
      { when: { type: 'leaveRadius', radius: 3 }, then: [{ ...glow(), intensity: 0 }] },
    ]),
  ).value
  const inside = createRuntime(spell)
  const first = inside.manifest(0, 1)
  assert.deepEqual(first.map((e) => [e.rule, e.action.type]), [[0, 'glow'], [1, 'glow']])
  assert.equal(first[0].action.intensity, 0.3)
  assert.equal(first[1].action.intensity, 0.9)
  // 不逐帧重复 enter
  assert.deepEqual(inside.tick(0.1, 1.2), [])
  assert.deepEqual(inside.tick(0.2, 2.99), [])
  // 离开触发一次 leave，再 tick 不重复
  assert.deepEqual(inside.tick(0.3, 3.01).map((e) => e.rule), [2])
  assert.deepEqual(inside.tick(0.4, 3.2), [])
  // 再次进入触发 enter
  assert.deepEqual(inside.tick(0.5, 2.5).map((e) => e.rule), [1])

  const outside = createRuntime(spell)
  assert.deepEqual(outside.manifest(0, 5), [{ rule: 0, action: spell.rules[0].then[0] }])
  // 初始在圈外：还没进入过时不会触发 leave
  assert.deepEqual(outside.tick(0.1, 5), [])
  assert.deepEqual(outside.tick(0.2, 2.5).map((e) => e.rule), [1])
  assert.deepEqual(outside.tick(0.3, 4).map((e) => e.rule), [2])
})

test('规则表顺序确定执行；重复显形重置；召回停止触发', () => {
  const spell = validateSpell(
    validSpell([
      { when: { type: 'enterRadius', radius: 4 }, then: [{ ...glow(), intensity: 0.9 }] },
      { when: { type: 'onSummon' }, then: [{ ...glow(), intensity: 0.2 }] },
    ]),
  ).value
  const machine = createRuntime(spell)
  assert.deepEqual(machine.manifest(0, 1).map((e) => e.rule), [0, 1])
  assert.deepEqual(machine.manifest(5, 1).map((e) => e.rule), [0, 1])
  machine.recall()
  assert.deepEqual(machine.manifest(10, 5), [{ rule: 1, action: spell.rules[1].then[0] }])
  assert.deepEqual(machine.tick(11, 5), [])
  machine.recall()
  assert.deepEqual(machine.tick(12, 0), [])
  assert.deepEqual(machine.use(13), [])
})

test('everySeconds 最短间隔、不补发风暴；onUse 去抖且只派发 onUse', () => {
  const spell = validateSpell(
    validSpell([
      { when: { type: 'everySeconds', seconds: 2 }, then: [{ type: 'pose', preset: 'spin', duration: 1, strength: 0.5 }] },
      { when: { type: 'onUse' }, then: [{ type: 'sound', notes: [1, 2], gap: 0.1 }] },
      { when: { type: 'onSummon' }, then: [{ type: 'say', text: '你好', seconds: 2 }] },
    ]),
  ).value
  const machine = createRuntime(spell)
  machine.manifest(0, 5)
  assert.deepEqual(machine.tick(1.99, 5), [])
  assert.deepEqual(machine.tick(2, 5).map((e) => e.rule), [0])
  assert.deepEqual(machine.tick(2.1, 5), [])
  assert.deepEqual(machine.tick(10, 5).map((e) => e.rule), [0])
  assert.deepEqual(machine.use(11).map((e) => e.rule), [1])
  assert.deepEqual(machine.use(11 + USE_DEBOUNCE / 2), [])
  assert.deepEqual(machine.use(11 + USE_DEBOUNCE + 0.01).map((e) => e.rule), [1])
})

test('本地模板覆盖灯、跟随、轻唤、祝福，并对宽泛/超纲用途如实 partial 或 none', () => {
  const light = localTemplate({
    purpose: '靠近时慢慢亮起来，大家走了就熄灭',
    features: { averageColor: '#aabbcc' },
  })
  assert.equal(light.coverage, 'full')
  assert.equal(light.limitations, '')
  assert.ok(validateEnvelope(light).ok)
  assert.deepEqual(light.spell.rules.map((r) => r.when.type), ['enterRadius', 'leaveRadius'])
  assert.equal(light.spell.rules[0].then[0].type, 'glow')
  assert.equal(light.spell.rules[1].then[0].intensity, 0)

  const follow = localTemplate({ purpose: '跟着我' })
  assert.equal(follow.coverage, 'full')
  assert.equal(follow.spell.rules[0].then[0].type, 'follow')
  assert.equal(follow.spell.rules[0].then[0].state, 'on')

  const action = localTemplate({ purpose: '点一下转圈并响一声' })
  assert.equal(action.coverage, 'full')
  const types = action.spell.rules.flatMap((r) => r.then.map((a) => a.type))
  assert.deepEqual(types.sort(), ['pose', 'sound'])

  const bless = localTemplate({ purpose: '给我一个小疾跑' })
  assert.equal(bless.spell.rules[0].when.type, 'onUse')
  assert.equal(bless.spell.rules[0].then[0].type, 'bless')
  assert.equal(bless.spell.rules[0].then[0].kind, 'sprint')

  const bridge = localTemplate({ purpose: '帮我修好桥' })
  assert.equal(bridge.coverage, 'none')
  assert.ok(bridge.limitations.length > 0)
  assert.equal(bridge.spell, null)
  assert.match(bridge.limitations, /不能修桥/)
  assert.ok(validateEnvelope(bridge).ok)

  const bridgeQuestion = localTemplate({ purpose: '能修好桥吗' })
  assert.equal(bridgeQuestion.coverage, 'none')
  assert.equal(bridgeQuestion.spell, null)
  assert.ok(validateEnvelope(bridgeQuestion).ok)

  for (const purpose of [
    '在夜晚发光',
    '白天睡觉晚上发光',
    '每到整点就响一声',
    '一到天黑就亮起来',
    '每天发光',
  ]) {
    const timed = localTemplate({ purpose })
    assert.equal(timed.coverage, 'partial', purpose)
    assert.match(timed.limitations, /只做成固定触发，没有实现时间条件/, purpose)
    assert.ok(timed.spell.rules.length > 0, purpose)
    assert.ok(validateEnvelope(timed).ok, purpose)
  }

  const conditional = localTemplate({ purpose: '只在夜晚发光' })
  assert.equal(conditional.coverage, 'partial')
  assert.match(conditional.limitations, /条件/)
  assert.match(conditional.limitations, /没有实现时间条件/)
  assert.ok(validateEnvelope(conditional).ok)

  const broad = localTemplate({ purpose: '它要会发光会跟着我还会在有人来的时候转圈唱歌，顺便修好咖啡机' })
  assert.equal(broad.coverage, 'partial')
  assert.ok(broad.limitations.length > 0)
  assert.ok(validateEnvelope(broad).ok)

  const empty = localTemplate({ purpose: '做一个可爱的东西' })
  assert.equal(empty.coverage, 'partial')
  assert.ok(empty.limitations.length > 0)
  assert.ok(validateEnvelope(empty).ok)

  const lines = summarizeSpell(light.spell)
  assert.equal(lines.length, 2)
  assert.match(lines[0], /靠近到 4 格以内/)
  assert.equal(/^\s*\d+[.、]/.test(lines[0]), false)
  assert.equal(/^\s*\d+[.、]/.test(lines[1]), false)
  assert.ok(lengthOf(lines[1]) > 5)
  const colorless = summarizeSpell(
    validSpell([
      {
        when: { type: 'onUse' },
        then: [
          { type: 'glow', intensity: 0.5, fade: 1 },
          { type: 'flash', intensity: 1, rise: 0.1, fall: 0.5 },
        ],
      },
    ]),
  )
  assert.match(colorless[0], /亮起柔和的光/)
  assert.match(colorless[0], /闪一下柔和的光/)
  assert.equal(colorless[0].includes('亮起 '), false)
})

test('像素级抠图：纯色背景连通去底、内部色块保留、画笔擦除恢复与裁剪特征', () => {
  const width = 7,
    height = 7,
    data = new Uint8ClampedArray(width * height * 4)
  const set = (x, y, r, g, b, a = 255) => data.set([r, g, b, a], (x + y * width) * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) set(x, y, 255, 255, 255)
  // 3x3 红环，中心留白（内部白色不与边界连通）
  for (let y = 2; y <= 4; y++)
    for (let x = 2; x <= 4; x++)
      if (!(x === 3 && y === 3)) set(x, y, 200, 30, 30)
  assert.equal(hasAlphaChannel(data), false)
  const background = estimateBackground(data, width, height)
  assert.equal(background.r, 255)
  assert.equal(background.b, 255)
  const removed = removeBackground(data, width, height, 20, background)
  assert.equal(removed.removed, 40)
  assert.equal(data[(0 + 0 * width) * 4 + 3], 0)
  assert.equal(data[(3 + 3 * width) * 4 + 3], 255)
  assert.equal(data[(3 + 3 * width) * 4], 255)
  assert.equal(data[(2 + 2 * width) * 4 + 3], 255)
  assert.equal(data[(2 + 2 * width) * 4], 200)

  const original = new Uint8ClampedArray(width * height * 4).fill(255)
  applyBrush(data, original, width, height, 3, 3, 1, 'erase')
  assert.equal(data[(3 + 3 * width) * 4 + 3], 0)
  applyBrush(data, original, width, height, 3, 3, 1, 'restore')
  assert.equal(data[(3 + 3 * width) * 4 + 3], 255)
  assert.equal(applyBrush(data, original, width, height, 25, 25, 1, 'restore'), 0)

  const line = new Uint8ClampedArray(width * height * 4).fill(255)
  strokeBrush(line, original, width, height, { x: -2, y: 3 }, { x: 6, y: 3 }, 0.5, 'erase')
  assert.equal(line[(0 + 3 * width) * 4 + 3], 0)
  assert.equal(line[(6 + 3 * width) * 4 + 3], 0)
  assert.equal(line[(0 + 2 * width) * 4 + 3], 255)

  const bounds = alphaBounds(data, width, height)
  assert.equal(bounds.width, 3)
  assert.equal(bounds.minX, 2)
  const crop = cropToBounds(data, width, height, 0)
  assert.equal(crop.width, 3)
  assert.equal(crop.height, 3)
  const features = computeFeatures(crop.data, crop.width, crop.height)
  assert.equal(features.width, 3)
  assert.equal(features.aspect, 1)
  assert.equal(features.transparentRatio, 0)
  assert.match(features.averageColor, /^#[0-9a-f]{6}$/)
  assert.ok(features.palette.length >= 1 && features.palette.length <= 4)
  const alphaFeatures = computeFeatures(new Uint8ClampedArray([10, 20, 30, 255, 0, 0, 0, 0]), 2, 1)
  assert.equal(alphaFeatures.transparentRatio, 0.5)
})

test('透明图片与文件限制的早拒绝（不依赖 Canvas）', async () => {
  const transparent = new Uint8ClampedArray([
    0, 0, 0, 0, 10, 20, 30, 128, 40, 50, 60, 255,
  ])
  assert.equal(hasAlphaChannel(transparent), true)
  const empty = new Uint8ClampedArray(16)
  assert.equal(alphaBounds(empty, 2, 2), null)
  await assert.rejects(
    () => decodeImageFile({ type: 'image/svg+xml', size: 10 }),
    /不支持 SVG/,
  )
  await assert.rejects(
    () => decodeImageFile({ type: 'image/png', size: 12 * 1024 * 1024 + 1 }),
    /12MB/,
  )
})

function routeResult(handler, { body = '', method = 'POST', headers = {} } = {}) {
  const req = {
    method,
    headers: {
      host: 'localhost',
      origin: 'http://localhost',
      'content-type': 'application/json',
      ...headers,
    },
    setEncoding() {},
    async *[Symbol.asyncIterator]() {
      yield typeof body === 'string' ? body : JSON.stringify(body)
    },
  }
  const res = {
    statusCode: 200,
    headers: {},
    chunks: [],
    setHeader(key, value) {
      this.headers[key] = value
    },
    end(raw) {
      this.chunks.push(raw)
      this.raw = raw
      this.body = raw ? JSON.parse(raw) : null
    },
  }
  return handler(req, res).then(() => res)
}

const requestFeatures = {
  width: 256,
  height: 256,
  aspect: 1,
  transparentRatio: 0.5,
  averageColor: '#aabbcc',
  palette: ['#aabbcc', '#112233'],
}
const requestBody = {
  name: '守夜萤灯',
  purpose: '有人靠近时慢慢亮起来，大家走了就熄灭',
  features: requestFeatures,
}

test('/api/dianjing 成功：模拟上游，只发送轻量摘要，输出经双端同一校验', async (t) => {
  let upstream = null
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    upstream = { url, init }
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              reply: '我会替你把夜路守成一盏小灯。',
              coverage: 'full',
              limitations: '',
              spell: validSpell([
                { when: { type: 'enterRadius', radius: 4 }, then: [glow(0.9, 1.2, '#ffd27a')] },
                { when: { type: 'leaveRadius', radius: 4 }, then: [glow(0, 1.5, '#000000')] },
              ]),
            }),
          },
        },
      ],
    })
  })
  const res = await routeResult(dianjingAssistant({ DEEPSEEK_API_KEY: 'test-only' }), { body: requestBody })
  assert.equal(res.statusCode, 200)
  assert.equal(res.body.ok, true)
  assert.equal(res.body.coverage, 'full')
  assert.equal(res.body.spell.rules.length, 2)
  assert.match(res.headers['content-type'], /json/)
  assert.equal(upstream.url, 'https://api.deepseek.com/chat/completions')
  assert.match(upstream.init.headers.Authorization, /^Bearer test-only$/)
  const sent = JSON.parse(upstream.init.body)
  assert.equal(sent.response_format.type, 'json_object')
  const user = JSON.parse(sent.messages[1].content)
  assert.deepEqual(user, requestBody)
  assert.equal(sent.messages[0].content.includes('bless'), true)
  assert.equal(sent.messages[0].content.includes('spell'), true)
  assert.equal(sent.messages[1].content.includes('image_url'), false)
  assert.equal(sent.messages[1].content.includes('base64'), false)
  assert.equal(sent.messages.length, 2)
})

test('/api/dianjing 诚实 none 与各种失败：不合法响应一律拒绝', async (t) => {
  const offlineRes = await routeResult(dianjingAssistant({}), { body: requestBody })
  assert.equal(offlineRes.statusCode, 200)
  assert.deepEqual(offlineRes.body, { offline: true })

  const forbidden = await routeResult(dianjingAssistant({ DEEPSEEK_API_KEY: 'k' }), {
    body: requestBody,
    headers: { origin: 'https://elsewhere.invalid' },
  })
  assert.equal(forbidden.statusCode, 403)
  const wrongMethod = await routeResult(dianjingAssistant({ DEEPSEEK_API_KEY: 'k' }), {
    body: requestBody,
    method: 'GET',
  })
  assert.equal(wrongMethod.statusCode, 403)
  const tooBig = await routeResult(dianjingAssistant({ DEEPSEEK_API_KEY: 'k' }), {
    body: 'x'.repeat(8200),
  })
  assert.equal(tooBig.statusCode, 413)
  const badRequest = await routeResult(dianjingAssistant({ DEEPSEEK_API_KEY: 'k' }), {
    body: { ...requestBody, extra: 'image' },
  })
  assert.equal(badRequest.statusCode, 400)

  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              reply: '这个我做不到。',
              coverage: 'none',
              limitations: '法库不能修桥。',
              spell: null,
            }),
          },
        },
      ],
    }),
  )
  const none = await routeResult(dianjingAssistant({ DEEPSEEK_API_KEY: 'k' }), { body: requestBody })
  assert.equal(none.statusCode, 200)
  assert.equal(none.body.ok, true)
  assert.equal(none.body.coverage, 'none')
  assert.equal(none.body.spell, null)

  for (const content of [
    'not json',
    JSON.stringify({ reply: 'x', coverage: 'full', limitations: '', spell: null }),
    JSON.stringify({ reply: 'x', coverage: 'partial', limitations: '', spell: validSpell() }),
    JSON.stringify({ reply: 'x', coverage: 'none', spell: null, limitations: '' }),
    JSON.stringify({ reply: 'x', coverage: 'full', limitations: '', spell: { version: 1, rules: [{ when: { type: 'onUse' }, then: [{ type: 'bless', kind: 'sprint', seconds: 1, cooldownSeconds: 30 }] }, { when: { type: 'onSummon' }, then: [{ type: 'bless', kind: 'sprint', seconds: 1, cooldownSeconds: 30 }] }] } }),
    '```json\n{"reply":"x"}\n```',
  ]) {
    const runner = dianjingAssistant({ DEEPSEEK_API_KEY: 'k' })
    t.mock.method(globalThis, 'fetch', async () =>
      Response.json({ choices: [{ message: { content } }] }),
    )
    const bad = await routeResult(runner, { body: requestBody })
    assert.equal(bad.statusCode, 502, content.slice(0, 50))
  }
})

test('上游异常、缺失 choices 或非 2xx 都返回 502，不泄露模型原文', async (t) => {
  const handler = dianjingAssistant({ DEEPSEEK_API_KEY: 'k' })
  t.mock.method(globalThis, 'fetch', async () => new Response('nope', { status: 503 }))
  let res = await routeResult(handler, { body: requestBody })
  assert.equal(res.statusCode, 502)
  assert.deepEqual(res.body, {})

  t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  res = await routeResult(handler, { body: requestBody })
  assert.equal(res.statusCode, 502)

  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('network down')
  })
  res = await routeResult(handler, { body: requestBody })
  assert.equal(res.statusCode, 502)
})
