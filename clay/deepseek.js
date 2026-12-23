// Only the current document owns the user's key. Never pass it to the game
// server, preferences, save data, history, or diagnostic messages.
import { whalePrompt, spiritPrompt } from './prompts.js'
import { valid } from './clay.js'

export const defaultModel = 'deepseek-v4-flash'
let active = null,
  reviewEnabled = true,
  reviewRounds = 3
const requests = new Set()
export const connected = () => !!active
export const settings = () => ({
  model: active?.model ?? defaultModel,
  memory: active?.memory ?? false,
  review: reviewEnabled,
  rounds: reviewRounds,
})
export function configure(
  key,
  model,
  memory,
  review = reviewEnabled,
  rounds = reviewRounds,
) {
  const next = credentials(key, model)
  reviewEnabled = review !== false
  reviewRounds = [1, 3, 5].includes(Number(rounds)) ? Number(rounds) : 3
  clearKey()
  active = { ...next, memory }
}
export function clearKey() {
  active = null
  for (const request of requests) request.abort()
}
function credentials(key, model) {
  key = key.trim() || active?.key
  model = model.trim() || defaultModel
  if (!key || !/^[!-~]{8,512}$/.test(key))
    throw new ConnectionError('请输入完整的 API Key，不要加 Bearer 或空格。')
  if (!/^[a-zA-Z0-9._-]{1,80}$/.test(model) || /^sk-/i.test(model))
    throw new ConnectionError('请检查模型名称，密钥应填在 API Key 一栏。')
  return { key, model }
}
class ConnectionError extends Error {}
export const describeError = (e) =>
  e instanceof ConnectionError
    ? e.message
    : '连接失败，请检查网络或浏览器跨域限制。'
const errors = {
  400: '请检查模型名称和请求格式。',
  401: 'API Key 无效，请重新填写。',
  402: 'DeepSeek 余额不足。',
  403: '访问受限，请检查密钥权限。',
  404: '模型不可用，请检查模型名称。',
  422: '模型或请求参数不受支持。',
  429: '请求过于频繁，请稍后再试。',
}
async function complete(
  { key, model },
  messages,
  max_tokens,
  controller,
  timeout = 45000,
) {
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        max_tokens,
        thinking: { type: 'disabled' },
        response_format: { type: 'json_object' },
        messages,
      }),
    })
    if (!res.ok)
      throw new ConnectionError(
        errors[res.status] || 'DeepSeek 暂时不可用，请稍后再试。',
      )
    try {
      const text = (await res.json()).choices[0].message.content
      if (typeof text !== 'string' || text.includes(key)) throw Error()
      const out = JSON.parse(text)
      if (typeof out?.reply !== 'string' || !out.reply.trim()) throw Error()
      return out
    } catch {
      throw new ConnectionError('模型回复格式不正确，请重试。')
    }
  } catch (e) {
    if (controller.signal.aborted)
      throw new ConnectionError('请求已取消或超时。')
    throw e
  } finally {
    clearTimeout(timer)
  }
}
export function testKey(key, model, controller) {
  return complete(
    credentials(key, model),
    [
      { role: 'system', content: '只输出 JSON 对象 {"reply":"ok"}。' },
      { role: 'user', content: JSON.stringify({ q: '连接测试' }) },
    ],
    64,
    controller,
  )
}

/**
 * Send a trusted, already-structured messages array (including optional
 * image_url parts) with the current in-memory key. The key never leaves this
 * module and is never returned to callers. Used by the rich AI-clay generator
 * and its multi-view reviewer; ordinary chat continues to use askFish().
 */
export async function requestModel(
  messages,
  { maxTokens = 6500, timeout = 65000 } = {},
) {
  if (!active) throw new ConnectionError('尚未启用 DeepSeek 直连。')
  if (!Array.isArray(messages) || !messages.length)
    throw new ConnectionError('请求内容为空。')
  const controller = new AbortController()
  requests.add(controller)
  try {
    const result = await complete(
      active,
      messages,
      maxTokens,
      controller,
      timeout,
    )
    if (controller.signal.aborted) throw new ConnectionError('请求已取消。')
    return result
  } finally {
    requests.delete(controller)
  }
}

// Keep Vite's local proxy as the default for development. Pages and the
// standalone HTML have no such endpoint.
export async function askFish(kind, payload) {
  const spirit = kind === 'dianjing'
  if (!active) {
    if (
      location.protocol === 'file:' ||
      location.hostname.endsWith('.github.io')
    )
      return { offline: true }
    const res = await fetch(spirit ? './api/dianjing' : './api/whale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) throw new ConnectionError('本地服务暂时不可用。')
    return res.json()
  }
  const controller = new AbortController()
  requests.add(controller)
  try {
    const system = spirit ? spiritPrompt : whalePrompt,
      data = spirit || active.memory ? payload : { q: payload.q }
    const result = await complete(
      active,
      [
        { role: 'system', content: system },
        { role: 'user', content: JSON.stringify(data) },
      ],
      spirit ? 1000 : 2500,
      controller,
    )
    if (controller.signal.aborted) throw new ConnectionError('请求已取消。')
    // Point-spirit replies go through the same validateEnvelope check in dianjing.js.
    if (spirit) return { ...result, ok: true }
    return {
      reply: result.reply.slice(0, 500),
      memory:
        typeof result.memory === 'string' ? result.memory.slice(0, 120) : '',
      parts: valid(result.parts) ? result.parts : null,
    }
  } finally {
    requests.delete(controller)
  }
}
