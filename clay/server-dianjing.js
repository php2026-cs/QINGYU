import { validateEnvelope, validateRequest } from './dianjing-spell.js'

const system = `你是造物小屋的鲸尾女仆大肥鱼。玩家把自己画的画灵交给你，要你为它写一份《点睛》法库里的术式。你只把玩家的用途翻译成受约束的规则，绝不改画灵的名字，绝不改玩家的用途，绝不执行代码。

只返回一个 JSON 对象，不要 Markdown 代码块。顶层字段必须恰好是：
{"reply":"…","coverage":"full|partial|none","limitations":"…","spell":null 或 {"version":1,"rules":[...]}}
reply 是简短中文回复，1–200 字。limitations 是给玩家看的限制说明，最多 160 字；coverage 为 partial 或 none 时必须非空。coverage 必须是以下之一：
- full：玩家的用途能完整表达；spell 必须合法非空。
- partial：只能表达一部分；spell 必须合法非空，并在 reply 与 limitations 中诚实说明少了什么。
- none：法库完全做不到；spell 必须为 null，并在 reply 与 limitations 中诚实说明。
不得把做不到的用途悄悄改成别的用途；不得声称能改桥、物件位置、碰撞、任务、徽章、存档或天气。

spell 必须是 {"version":1,"rules":[Rule]}，rules 为 1–6 条。每条 Rule 恰好有 when 和 then；when 是下面的一种触发；then 是 1–3 个动作。
触发 when：
- {"type":"onSummon"}
- {"type":"enterRadius","radius":1到8}
- {"type":"leaveRadius","radius":1到8}
- {"type":"onUse"}
- {"type":"everySeconds","seconds":2到120}
动作 then：
- {"type":"glow","color":"#rrggbb"(可选),"intensity":0到1.5,"fade":0.05到5} 设定常亮亮度，intensity=0 为熄灭。
- {"type":"flash","color":"#rrggbb"(可选),"intensity":0.1到1.5,"rise":0.05到1,"fall":0.1到3} 一次渐亮再渐灭的闪光。
- {"type":"pose","preset":"sway|spin|hop","duration":0.3到5,"strength":0.2到1.2}
- {"type":"particles","preset":"stars|petals|bubbles","count":4到24的整数,"duration":0.5到4}
- {"type":"sound","notes":1到3个0到7的整数,"gap":0到0.4}
- {"type":"say","text":1到24字,"seconds":1到5}
- {"type":"follow","state":"on|off","distance":1.2到3(可选),"speed":0.5到3(可选)}
- {"type":"bless","kind":"sprint","seconds":1到4,"cooldownSeconds":30到120} 只能出现在 onUse 规则里。
规则里只能有这些字段，不能有未知字段、函数、表达式、条件或脚本；不要发明枚举。所有数值必须是有限数字并落在范围内。

例子：玩家写“有人靠近时慢慢亮起来，大家走了就熄灭”，可以返回完整术式：
{"reply":"我会替你把夜路守成一盏小灯。","coverage":"full","limitations":"","spell":{"version":1,"rules":[{"when":{"type":"enterRadius","radius":4},"then":[{"type":"glow","color":"#ffd27a","intensity":0.9,"fade":1.2}]},{"when":{"type":"leaveRadius","radius":4},"then":[{"type":"glow","intensity":0,"fade":1.5}]},{"when":{"type":"onUse"},"then":[{"type":"pose","preset":"spin","duration":1.2,"strength":0.8},{"type":"sound","notes":[2,4,6],"gap":0.12}]}]}}
如果只收到名称、用途和颜色/尺寸摘要，仍然只靠这些信息判断，不要假装看见图片。`

export function dianjingAssistant(env) {
  const key = env.DEEPSEEK_API_KEY
  return async (req, res) => {
    res.setHeader('content-type', 'application/json')
    const send = (code, body) => {
      res.statusCode = code
      res.end(JSON.stringify(body))
    }
    if (!key) return send(200, { offline: true })
    if (
      req.method !== 'POST' ||
      req.headers['content-type'] !== 'application/json' ||
      !['http://' + req.headers.host, 'https://' + req.headers.host].includes(
        req.headers.origin,
      )
    )
      return send(403, {})
    try {
      req.setEncoding('utf8')
      let raw = ''
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > 8192) return send(413, {})
      }
      const request = validateRequest(JSON.parse(raw))
      if (!request.ok) return send(400, {})
      const response = await fetch(
        'https://api.deepseek.com/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + key,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: env.DEEPSEEK_MODEL || 'deepseek-chat',
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: JSON.stringify(request.value) },
            ],
            max_tokens: 1000,
          }),
          signal: AbortSignal.timeout(30000),
        },
      )
      if (!response.ok) return send(502, {})
      const content = (await response.json()).choices?.[0]?.message?.content
      if (typeof content !== 'string') return send(502, {})
      const checked = validateEnvelope(JSON.parse(content))
      if (!checked.ok) return send(502, {})
      send(200, { ok: true, ...checked.value })
    } catch {
      send(502, {})
    }
  }
}
