// 《点睛》共享术式契约。浏览器与服务端都导入这里，校验规则完全一致。
// 此文件不访问 DOM、Three.js 或网络，可在 Node 与浏览器里直接运行。

export const LIMITS = Object.freeze({
  reply: 200,
  limitations: 160,
  name: 12,
  purpose: [4, 120],
  say: 24,
  rules: 6,
  actions: 3,
})

export const COVERAGE_LABELS = {
  full: '完整术式',
  partial: '只实现了一部分',
  none: '无能为力',
}

const HEX = /^#[0-9a-f]{6}$/i,
  CONTROL = /[\u0000-\u001f\u007f-\u009f]/g,
  INVISIBLE = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,
  TRIGGERS = new Set([
    'onSummon',
    'enterRadius',
    'leaveRadius',
    'onUse',
    'everySeconds',
  ]),
  ACTIONS = new Set([
    'glow',
    'flash',
    'pose',
    'particles',
    'sound',
    'say',
    'follow',
    'bless',
  ])

const fail = (error) => ({ ok: false, error })
const ok = (value) => ({ ok: true, value })
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key)
const object = (value) =>
  !!value && typeof value === 'object' && !Array.isArray(value)
const number = (value) =>
  typeof value === 'number' && Number.isFinite(value)

export const lengthOf = (text) => [...text].length

export function cleanText(value) {
  if (typeof value !== 'string') return ''
  return value
    .normalize('NFC')
    .replace(INVISIBLE, '')
    .replace(CONTROL, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function textField(value, { min = 0, max, label }) {
  if (typeof value !== 'string') return fail(label + '必须是文字')
  const text = cleanText(value)
  if (lengthOf(text) < min)
    return fail(`${label}至少需要 ${min} 个字`)
  if (lengthOf(text) > max) return fail(`${label}不能超过 ${max} 个字`)
  return ok(text)
}

function checkKeys(value, allowed, required) {
  if (!object(value)) return fail('术式必须是对象')
  for (const key of Object.keys(value))
    if (!allowed.includes(key)) return fail('出现未知字段：' + key)
  for (const key of required)
    if (!own(value, key)) return fail('缺少字段：' + key)
  return null
}

const inRange = (value, min, max) =>
  number(value) && value >= min && value <= max

export function validateIdentity(input) {
  if (!object(input)) return fail('名称和用途格式不正确')
  const name = textField(input.name, {
      min: 1,
      max: LIMITS.name,
      label: '名称',
    }),
    purpose = textField(input.purpose, {
      min: LIMITS.purpose[0],
      max: LIMITS.purpose[1],
      label: '用途',
    })
  if (!name.ok) return name
  if (!purpose.ok) return purpose
  return ok({ name: name.value, purpose: purpose.value })
}

function validateTrigger(value) {
  if (!object(value) || !TRIGGERS.has(value.type))
    return fail('未知的触发类型')
  switch (value.type) {
    case 'onSummon':
    case 'onUse':
      return (
        checkKeys(value, ['type'], ['type']) ||
        ok({ type: value.type })
      )
    case 'enterRadius':
    case 'leaveRadius': {
      const bad = checkKeys(value, ['type', 'radius'], ['type', 'radius'])
      if (bad) return bad
      if (!inRange(value.radius, 1, 8)) return fail('半径超出范围')
      return ok({ type: value.type, radius: value.radius })
    }
    case 'everySeconds': {
      const bad = checkKeys(value, ['type', 'seconds'], ['type', 'seconds'])
      if (bad) return bad
      if (!inRange(value.seconds, 2, 120)) return fail('间隔超出范围')
      return ok({ type: 'everySeconds', seconds: value.seconds })
    }
  }
  return fail('未知的触发类型')
}

function validateAction(value, trigger) {
  if (!object(value) || !ACTIONS.has(value.type)) return fail('未知的动作类型')
  const type = value.type
  if (type === 'glow') {
    const bad = checkKeys(
      value,
      ['type', 'color', 'intensity', 'fade'],
      ['type', 'intensity', 'fade'],
    )
    if (bad) return bad
    if (own(value, 'color') && !HEX.test(value.color))
      return fail('颜色必须是 #rrggbb')
    if (!inRange(value.intensity, 0, 1.5)) return fail('亮度超出范围')
    if (!inRange(value.fade, 0.05, 5)) return fail('渐亮时间超出范围')
    return ok({
      type,
      ...(own(value, 'color') ? { color: value.color.toLowerCase() } : {}),
      intensity: value.intensity,
      fade: value.fade,
    })
  }
  if (type === 'flash') {
    const bad = checkKeys(
      value,
      ['type', 'color', 'intensity', 'rise', 'fall'],
      ['type', 'intensity', 'rise', 'fall'],
    )
    if (bad) return bad
    if (own(value, 'color') && !HEX.test(value.color))
      return fail('颜色必须是 #rrggbb')
    if (!inRange(value.intensity, 0.1, 1.5)) return fail('闪光亮度超出范围')
    if (!inRange(value.rise, 0.05, 1)) return fail('闪光渐亮超出范围')
    if (!inRange(value.fall, 0.1, 3)) return fail('闪光渐灭超出范围')
    return ok({
      type,
      ...(own(value, 'color') ? { color: value.color.toLowerCase() } : {}),
      intensity: value.intensity,
      rise: value.rise,
      fall: value.fall,
    })
  }
  if (type === 'pose') {
    const bad = checkKeys(
      value,
      ['type', 'preset', 'duration', 'strength'],
      ['type', 'preset', 'duration', 'strength'],
    )
    if (bad) return bad
    if (!['sway', 'spin', 'hop'].includes(value.preset))
      return fail('未知的姿态')
    if (!inRange(value.duration, 0.3, 5)) return fail('姿态时长超出范围')
    if (!inRange(value.strength, 0.2, 1.2)) return fail('姿态强度超出范围')
    return ok({
      type,
      preset: value.preset,
      duration: value.duration,
      strength: value.strength,
    })
  }
  if (type === 'particles') {
    const bad = checkKeys(
      value,
      ['type', 'preset', 'count', 'duration'],
      ['type', 'preset', 'count', 'duration'],
    )
    if (bad) return bad
    if (!['stars', 'petals', 'bubbles'].includes(value.preset))
      return fail('未知的粒子')
    if (
      !Number.isInteger(value.count) ||
      value.count < 4 ||
      value.count > 24
    )
      return fail('粒子数量超出范围')
    if (!inRange(value.duration, 0.5, 4)) return fail('粒子时长超出范围')
    return ok({
      type,
      preset: value.preset,
      count: value.count,
      duration: value.duration,
    })
  }
  if (type === 'sound') {
    const bad = checkKeys(
      value,
      ['type', 'notes', 'gap'],
      ['type', 'notes', 'gap'],
    )
    if (bad) return bad
    if (
      !Array.isArray(value.notes) ||
      value.notes.length < 1 ||
      value.notes.length > 3 ||
      !value.notes.every(
        (note) => Number.isInteger(note) && note >= 0 && note <= 7,
      )
    )
      return fail('音符超出范围')
    if (!inRange(value.gap, 0, 0.4)) return fail('音符间隔超出范围')
    return ok({ type, notes: [...value.notes], gap: value.gap })
  }
  if (type === 'say') {
    const bad = checkKeys(value, ['type', 'text', 'seconds'], [
      'type',
      'text',
      'seconds',
    ])
    if (bad) return bad
    if (typeof value.text !== 'string')
      return fail('气泡文字必须是文字')
    const text = cleanText(value.text)
    if (!lengthOf(text) || lengthOf(text) > LIMITS.say)
      return fail('气泡文字长度超出范围')
    if (!inRange(value.seconds, 1, 5)) return fail('气泡时长超出范围')
    return ok({ type, text, seconds: value.seconds })
  }
  if (type === 'follow') {
    const bad = checkKeys(
      value,
      ['type', 'state', 'distance', 'speed'],
      ['type', 'state'],
    )
    if (bad) return bad
    if (!['on', 'off'].includes(value.state)) return fail('未知的跟随状态')
    if (own(value, 'distance') && !inRange(value.distance, 1.2, 3))
      return fail('跟随距离超出范围')
    if (own(value, 'speed') && !inRange(value.speed, 0.5, 3))
      return fail('跟随速度超出范围')
    return ok({
      type,
      state: value.state,
      ...(own(value, 'distance') ? { distance: value.distance } : {}),
      ...(own(value, 'speed') ? { speed: value.speed } : {}),
    })
  }
  // bless 是唯一只能出现在 onUse 中的动作。
  if (trigger !== 'onUse') return fail('疾跑祝福只能由点击或轻唤触发')
  const bad = checkKeys(
    value,
    ['type', 'kind', 'seconds', 'cooldownSeconds'],
    ['type', 'kind', 'seconds', 'cooldownSeconds'],
  )
  if (bad) return bad
  if (value.kind !== 'sprint') return fail('未知的祝福种类')
  if (!inRange(value.seconds, 1, 4)) return fail('疾跑祝福时长超出范围')
  if (
    !number(value.cooldownSeconds) ||
    value.cooldownSeconds < 30 ||
    value.cooldownSeconds > 120
  )
    return fail('祝福冷却超出范围')
  return ok({
    type,
    kind: 'sprint',
    seconds: value.seconds,
    cooldownSeconds: value.cooldownSeconds,
  })
}

export function validateSpell(value) {
  const bad = checkKeys(value, ['version', 'rules'], ['version', 'rules'])
  if (bad) return bad
  if (value.version !== 1) return fail('术式版本不受支持')
  if (
    !Array.isArray(value.rules) ||
    value.rules.length < 1 ||
    value.rules.length > LIMITS.rules
  )
    return fail('规则数量超出范围')
  const rules = []
  for (const rule of value.rules) {
    const ruleBad = checkKeys(rule, ['when', 'then'], ['when', 'then'])
    if (ruleBad) return ruleBad
    const when = validateTrigger(rule.when)
    if (!when.ok) return when
    if (
      !Array.isArray(rule.then) ||
      rule.then.length < 1 ||
      rule.then.length > LIMITS.actions
    )
      return fail('每条规则的动作数量超出范围')
    const actions = []
    for (const action of rule.then) {
      const checked = validateAction(action, when.value.type)
      if (!checked.ok) return checked
      actions.push(checked.value)
    }
    rules.push({ when: when.value, then: actions })
  }
  return ok({ version: 1, rules })
}

export function validateEnvelope(value) {
  const keys = ['reply', 'coverage', 'limitations', 'spell']
  // limitations 在 full 时允许省略；partial / none 会在下面要求非空。
  const bad = checkKeys(value, keys, ['reply', 'coverage', 'spell'])
  if (bad) return bad
  if (!['full', 'partial', 'none'].includes(value.coverage))
    return fail('coverage 必须是 full、partial 或 none')
  const reply = textField(value.reply, {
    min: 1,
    max: LIMITS.reply,
    label: '回复',
  })
  if (!reply.ok) return reply
  const limitations = own(value, 'limitations')
    ? textField(value.limitations, {
        min: 0,
        max: LIMITS.limitations,
        label: '限制说明',
      })
    : ok('')
  if (!limitations.ok) return limitations
  const { coverage } = value
  if ((coverage === 'partial' || coverage === 'none') && !limitations.value)
    return fail('部分实现或无能为力时必须说明限制')
  if (coverage === 'none') {
    if (value.spell !== null) return fail('无能为力时 spell 必须为 null')
    return ok({
      reply: reply.value,
      coverage,
      limitations: limitations.value,
      spell: null,
    })
  }
  const spell = validateSpell(value.spell)
  if (!spell.ok) return spell
  return ok({
    reply: reply.value,
    coverage,
    limitations: limitations.value,
    spell: spell.value,
  })
}

function validateFeatures(value) {
  const keys = [
    'width',
    'height',
    'aspect',
    'transparentRatio',
    'averageColor',
    'palette',
  ]
  const bad = checkKeys(value, keys, keys)
  if (bad) return bad
  if (
    !Number.isInteger(value.width) ||
    value.width < 1 ||
    value.width > 4096 ||
    !Number.isInteger(value.height) ||
    value.height < 1 ||
    value.height > 4096
  )
    return fail('图片尺寸超出范围')
  if (!number(value.aspect) || value.aspect <= 0 || value.aspect > 100)
    return fail('图片宽高比不合法')
  if (!inRange(value.transparentRatio, 0, 1))
    return fail('透明比例不合法')
  if (!HEX.test(value.averageColor)) return fail('平均色不合法')
  if (
    !Array.isArray(value.palette) ||
    value.palette.length < 1 ||
    value.palette.length > 6 ||
    !value.palette.every((color) => HEX.test(color))
  )
    return fail('调色板不合法')
  return ok({
    width: value.width,
    height: value.height,
    aspect: value.aspect,
    transparentRatio: value.transparentRatio,
    averageColor: value.averageColor.toLowerCase(),
    palette: value.palette.map((color) => color.toLowerCase()),
  })
}

export function validateRequest(value) {
  const bad = checkKeys(
    value,
    ['name', 'purpose', 'features', 'previousSpell'],
    ['name', 'purpose', 'features'],
  )
  if (bad) return bad
  const identity = validateIdentity(value)
  if (!identity.ok) return identity
  const features = validateFeatures(value.features)
  if (!features.ok) return features
  let previousSpell
  if (own(value, 'previousSpell')) {
    const checked = validateSpell(value.previousSpell)
    if (!checked.ok) return checked
    previousSpell = checked.value
  }
  return ok({
    name: identity.value.name,
    purpose: identity.value.purpose,
    features: features.value,
    ...(previousSpell ? { previousSpell } : {}),
  })
}

export function coverageLabel(coverage) {
  return COVERAGE_LABELS[coverage] || '未标注'
}

function triggerText(when) {
  switch (when.type) {
    case 'onSummon':
      return '它显形时'
    case 'enterRadius':
      return `你靠近到 ${when.radius} 格以内时`
    case 'leaveRadius':
      return `你离开 ${when.radius} 格外时`
    case 'onUse':
      return '你点击或轻唤它时'
    case 'everySeconds':
      return `每 ${when.seconds} 秒`
  }
  return '某时'
}

const POSE_TEXT = { sway: '轻轻摇晃', spin: '转个圈', hop: '跳一下' },
  PARTICLE_TEXT = { stars: '星屑', petals: '花瓣', bubbles: '泡泡' }

function actionText(action) {
  switch (action.type) {
    case 'glow':
      return action.intensity === 0
        ? `用 ${action.fade} 秒慢慢熄灭`
        : `${action.color ? `亮起 ${action.color} 的光` : '亮起柔和的光'}（亮度 ${action.intensity}，渐亮 ${action.fade} 秒）`
    case 'flash':
      return action.color ? `闪一下 ${action.color} 的光` : '闪一下柔和的光'
    case 'pose':
      return POSE_TEXT[action.preset]
    case 'particles':
      return `撒出 ${action.count} 粒${PARTICLE_TEXT[action.preset]}`
    case 'sound':
      return `发出 ${action.notes.length} 个音符`
    case 'say':
      return `说「${action.text}」`
    case 'follow':
      return action.state === 'on' ? '开始跟着你' : '停下来等你'
    case 'bless':
      return `给你 ${action.seconds} 秒短时疾跑（冷却 ${action.cooldownSeconds} 秒）`
  }
  return '做一个小动作'
}

export function summarizeSpell(spell) {
  const checked = validateSpell(spell)
  if (!checked.ok) return []
  // 纯数据摘要不带序号；界面上的 <ol> 负责 1、2、3 的显示，避免双重编号。
  return checked.value.rules.map(
    (rule) => `${triggerText(rule.when)}，它会${rule.then.map(actionText).join('，然后')}。`,
  )
}

// ---------------------------------------------------------------------------
// 离线本地模板：同样输出已验证的 reply/coverage/limitations/spell，但绝不
// 冒充大肥鱼生成的术式。模板只覆盖明确可识别的小意图；其余一律标 partial。

const LOCAL_REPLY =
  '这是本地模板写出的示意术式，不是大肥鱼写的。确认后才会生效；没能实现的部分会写在限制说明里。'

const LOCAL_NONE_REPLY =
  '这是本地模板，不是大肥鱼写的。这条用途超出了离线模板能做的范围，不能假装实现。'

const LOCAL_LIMITATIONS = {
  generic: '离线模板只生成了通用的轻唤回应，没有理解这条用途的其他要求。',
  broad: '离线模板只实现了能识别的部分，用途中较宽泛或额外的要求没有实现。',
  time: '离线模板不支持昼夜、时间或反复定时等条件，只做成固定触发，没有实现时间条件。',
  condition: '离线模板不支持只在某种条件下生效，只做了固定触发。',
  toggle: '离线模板不支持开关切换，只做了固定动作。',
  unsupported: '离线模板只覆盖灯光、跟随、轻唤回应、星屑和短时疾跑，其他要求没有实现。',
  negation: '离线模板没有完整理解否定说法，只实现了能识别的部分。',
}

const INTENTS = [
  {
    key: 'light',
    test: /灯|亮起来|亮起|发光|照亮|照明|夜光|萤火|暖光|微光|光晕|点亮/,
  },
  { key: 'follow', test: /跟随|跟着|陪我|陪伴|同行|随行|跟在/ },
  {
    key: 'particles',
    test: /星屑|星星|星光|花瓣|花雨|撒花|泡泡|气泡|粒子|闪光|亮片/,
  },
  {
    key: 'respond',
    test: /转圈|旋转|跳一下|跳动|跳跃|跳舞|摇晃|摇摆|挥手|招手|打招呼|回应|打招呼/,
  },
  {
    key: 'sound',
    test: /声音|叮|铃|响一声|响一下|响起|响声|音乐|唱歌|哼|音符|叫声/,
  },
  { key: 'bless', test: /疾跑|加速|冲刺|祝福|加油|打气|跑快|快跑/ },
]

const UNSUPPORTED =
    /修桥|修好|修复|开门|打开门|解锁|种树|种植|下雨|放晴|天气|传送|飞起来|变大|变小|变形|换色|改背景|换背景|任务|徽章|解谜|保存|删除|编程|代码/,
  CONDITIONS = /只在|只有|如果|要是|除非|才[能会]?|当.+?[时后]/,
  TIME_CONDITION =
    /夜晚|晚上|夜里|夜间|半夜|深夜|凌晨|白天|早晨|清晨|上午|中午|下午|黄昏|傍晚|午夜|天亮|天黑|日落|日出|每夜|每晚|每天|每日|整天|终夜|昼夜|每到|每逢|每当|每次|一到.{0,12}就/,
  TOGGLES = /切换|关了再开|再点.*(?:关|停)|打开.*关闭|关闭.*打开/,
  NEGATION = /不要.{0,2}跟|别.{0,2}跟|不(?:用|要)?陪|不(?:要|用)?亮/,
  SEQUENCE = /然后|之后|再然后|接着|同时|并且|而且|另外|先.+再|轮流/,
  BROAD = /顺便|最好|可以的话|尽量|还有|此外/

function quoteText(purpose) {
  const match = purpose.match(/[「“"]([^」”"]{1,24})[」”"]/)
  return match ? cleanText(match[1]) : ''
}

export function localTemplate({ purpose, features } = {}) {
  const text = cleanText(purpose || ''),
    clauses = text
      .split(/[，,。；;！!？?\n]+|(?:并且|然后|同时|而且)/)
      .map((part) => part.trim())
      .filter(Boolean),
    found = new Set(),
    clauseFound = clauses.map(
      (clause) =>
        new Set(
          INTENTS.filter((intent) => intent.test.test(clause)).map(
            (intent) => intent.key,
          ),
        ),
    )
  for (const set of clauseFound) for (const key of set) found.add(key)
  const quote = quoteText(text)
  const has = (key) => found.has(key)
  const hasAnyIntent =
    has('light') ||
    has('follow') ||
    has('particles') ||
    has('respond') ||
    has('sound') ||
    has('bless') ||
    !!quote
  // 明确完全超纲（如“能修好桥吗”）时不拿通用回应冒充部分实现：直接
  // coverage:none、spell:null。只命中了超纲词但还有可识别意图时仍 partial。
  if (!hasAnyIntent && UNSUPPORTED.test(text)) {
    const checked = validateEnvelope({
      reply: LOCAL_NONE_REPLY,
      coverage: 'none',
      limitations:
        '离线模板只覆盖灯光、跟随、轻唤回应、星屑和短时疾跑，不能修桥、改物件、天气或存档。',
      spell: null,
    })
    if (!checked.ok) throw new Error('本地模板内部校验失败：' + checked.error)
    return checked.value
  }
  const unrecognizedClause = clauses.some((clause, index) => {
    if (clauseFound[index].size) return false
    if (quoteText(clause)) return false
    if (has('light') && /熄灭|暗下|暗下来|关灯|关闭|走了|离开|走远|走开|没人/.test(clause))
      return false
    if (has('follow') && /停下|停止|别跟|不要跟|不用跟/.test(clause))
      return false
    return true
  })
  const lightColor = '#ffd88a'
  const near = /靠近|接近|走近|有人|来人|附近/.test(text),
    far = /离开|走远|走开|没人/.test(text),
    always = /一直亮|始终亮|常亮|总是亮/.test(text),
    clickFlash = /(?:点|碰|轻触).{0,6}(?:亮|闪)|亮一下|闪一下/.test(text),
    posePreset = /转圈|旋转/.test(text)
      ? 'spin'
      : /跳/.test(text)
        ? 'hop'
        : 'sway',
    particlePreset = /泡/.test(text)
      ? 'bubbles'
      : /花瓣|花雨|撒花|花/.test(text)
        ? 'petals'
        : 'stars'
  const radiusMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:米|格|步|以内|内?)/),
    nearRadius = radiusMatch
      ? Math.min(8, Math.max(1, Number(radiusMatch[1])))
      : 4

  const rules = []
  const add = (when, action) => {
    if (rules.length >= LIMITS.rules) return false
    rules.push({ when, then: [action] })
    return true
  }
  const onUseRules = []
  const addOnUse = (action) => {
    if (
      !onUseRules.length ||
      onUseRules[onUseRules.length - 1].then.length >= LIMITS.actions
    ) {
      if (rules.length + onUseRules.length >= LIMITS.rules) return false
      onUseRules.push({ when: { type: 'onUse' }, then: [] })
    }
    onUseRules[onUseRules.length - 1].then.push(action)
    return true
  }

  const partialReasons = []
  const flag = (reason) => {
    if (!partialReasons.includes(reason)) partialReasons.push(reason)
  }
  if (!hasAnyIntent) flag('generic')
  if (UNSUPPORTED.test(text)) flag('unsupported')
  if (TIME_CONDITION.test(text)) flag('time')
  if (CONDITIONS.test(text)) flag('condition')
  if (TOGGLES.test(text)) flag('toggle')
  if (NEGATION.test(text)) flag('negation')
  if (unrecognizedClause) flag('broad')
  if (SEQUENCE.test(text) || BROAD.test(text) || lengthOf(text) > 40 || clauses.length > 3)
    flag('broad')
  if (has('follow') && /(?:点|碰|轻触).{0,4}跟|跟.{0,4}(?:点|碰)/.test(text))
    flag('toggle')
  if ((near || far) && (has('follow') || has('respond') || has('sound') || has('bless')))
    flag('broad')

  // 灯光：靠近/离开的固定灯，或常亮灯，或点一下闪光。
  if (has('light')) {
    if (near || far) {
      add(
        { type: 'enterRadius', radius: nearRadius },
        { type: 'glow', color: lightColor, intensity: 0.9, fade: 1.2 },
      )
      add(
        { type: 'leaveRadius', radius: nearRadius },
        { type: 'glow', intensity: 0, fade: 1.5 },
      )
      if (has('particles'))
        add(
          { type: 'enterRadius', radius: nearRadius },
          {
            type: 'particles',
            preset: particlePreset,
            count: 10,
            duration: 1.4,
          },
        )
    } else if (clickFlash) {
      addOnUse({
        type: 'flash',
        color: lightColor,
        intensity: 1,
        rise: 0.15,
        fall: 1.2,
      })
    } else {
      add(
        { type: 'onSummon' },
        { type: 'glow', color: lightColor, intensity: 0.9, fade: 1.2 },
      )
      if (always === false && near === false && far === false) {
        // 没有说明关闭条件：常亮是最接近的完整实现。
      }
    }
  }

  if (has('follow')) {
    if (NEGATION.test(text)) {
      // 不把“不要跟着我”反成“跟随我”。
    } else
      add(
        { type: 'onSummon' },
        { type: 'follow', state: 'on', distance: 1.4, speed: 2 },
      )
  }

  if (has('particles') && !(near || far))
    addOnUse({
      type: 'particles',
      preset: particlePreset,
      count: 12,
      duration: 1.6,
    })
  if (has('particles') && !has('light') && (near || far))
    add(
      { type: 'enterRadius', radius: nearRadius },
      {
        type: 'particles',
        preset: particlePreset,
        count: 10,
        duration: 1.4,
      },
    )
  if (has('respond'))
    addOnUse({
      type: 'pose',
      preset: posePreset,
      duration: 1.1,
      strength: 0.8,
    })
  if (has('sound'))
    addOnUse({ type: 'sound', notes: [2, 4, 6], gap: 0.12 })
  if (quote) addOnUse({ type: 'say', text: quote, seconds: 3 })
  if (has('bless') && !NEGATION.test(text))
    addOnUse({
      type: 'bless',
      kind: 'sprint',
      seconds: 3,
      cooldownSeconds: 30,
    })

  if (!rules.length && !onUseRules.length) {
    addOnUse({ type: 'pose', preset: 'sway', duration: 1, strength: 0.6 })
    addOnUse({
      type: 'particles',
      preset: 'stars',
      count: 8,
      duration: 1.2,
    })
    addOnUse({ type: 'sound', notes: [2, 4, 6], gap: 0.12 })
  }

  const allRules = [...rules, ...onUseRules]
  if (allRules.length > LIMITS.rules)
    return {
      reply: LOCAL_REPLY,
      coverage: 'none',
      limitations: '离线模板无法把这条用途压进规则数量上限。',
      spell: null,
    }
  const partial = partialReasons.length > 0
  const primary = partialReasons.includes('unsupported')
    ? 'unsupported'
    : partialReasons.includes('time')
      ? 'time'
      : partialReasons.includes('condition')
        ? 'condition'
        : partialReasons.includes('toggle')
          ? 'toggle'
          : partialReasons.includes('negation')
            ? 'negation'
            : !hasAnyIntent
              ? 'generic'
              : 'broad'
  const limitations = partial
    ? LOCAL_LIMITATIONS[primary] || LOCAL_LIMITATIONS.broad
    : ''
  const envelope = {
    reply: LOCAL_REPLY,
    coverage: partial ? 'partial' : 'full',
    limitations,
    spell: { version: 1, rules: allRules },
  }
  const checked = validateEnvelope(envelope)
  if (!checked.ok) throw new Error('本地模板内部校验失败：' + checked.error)
  return checked.value
}
