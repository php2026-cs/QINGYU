import { validateEnvelope, validateRequest } from './dianjing-spell.js'

import { spiritPrompt as system } from './prompts.js'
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
