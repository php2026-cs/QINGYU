import { valid } from './clay.js'
import { whalePrompt as system } from './prompts.js'
export function assistant(env) {
  const key = env.DEEPSEEK_API_KEY
  return async (req, res) => {
    res.setHeader('content-type', 'application/json')
    const send = (code, obj) => {
      res.statusCode = code
      res.end(JSON.stringify(obj))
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
        if (raw.length > 16384) return send(413, {})
      }
      const data = JSON.parse(raw)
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
              { role: 'user', content: JSON.stringify(data) },
            ],
            max_tokens: 2500,
          }),
          signal: AbortSignal.timeout(45000),
        },
      )
      if (!response.ok) return send(502, {})
      const out = JSON.parse((await response.json()).choices[0].message.content)
      send(200, {
        reply: String(out.reply).slice(0, 500),
        memory: String(out.memory || '').slice(0, 120),
        parts: valid(out.parts) ? out.parts : null,
      })
    } catch {
      send(502, {})
    }
  }
}
