import { test } from 'node:test'
import assert from 'node:assert/strict'
import { form, brush, geometry, valid } from './clay.js'
import { demo } from './designs.js'
import { spans, supported } from './terrain.js'
import { Vector3 } from 'three'
test('21 walkable spans and open void', () => {
  assert.equal(new Set(spans.map((s) => s.i + '-' + s.j)).size, 21)
  for (const { p, ux, uz, len } of spans)
    for (let d = 0; d <= len; d += 0.08)
      assert(supported(p.x + ux * d, p.z + uz * d))
  assert.equal(supported(12, 4), false)
})
test('valid demo geometry and bounded untrusted input', () => {
  for (const name of ['兔', '企鹅', '鲸鱼']) {
    const model = form(demo(name)),
      g = geometry(model)
    assert(g.attributes.position.count > 1000)
    assert(g.attributes.normal.array.every(Number.isFinite))
  }
  assert(!valid([[0, 0, 999, 1, 1, 1, 'bad']]))
})
test('brush strokes update sculpted and painted data', () => {
  const m = form(demo('兔')),
    p = new Vector3(0.16, 0.1, 0.43),
    n = new Vector3(0, 0, 1)
  const before = m.rgb.slice()
  brush(m, p, n, '上色', 0.18, 0.9, '#223344', true)
  assert(m.rgb.some((v, i) => v !== before[i]))
  for (const tool of ['添泥', '削减', '平滑', '拉伸', '按压', '刻线', '切平']) {
    const original = m.field.slice()
    brush(m, p, n, tool, 0.2, 0.83, '#223344', true)
    assert(
      m.field.some((v, i) => v !== original[i]),
      tool,
    )
    assert(m.field.every(Number.isFinite))
  }
})
import { assistant } from './server.js'
test('only same-origin POST can request a demo, model output is validated', async (t) => {
  let calls = 0
  t.mock.method(globalThis, 'fetch', async () => {
    calls++
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              reply: '好了',
              parts: demo('企鹅'),
              memory: '喜欢企鹅',
            }),
          },
        },
      ],
    })
  })
  const run = assistant({ DEEPSEEK_API_KEY: 'test-only' })
  const res = {
    setHeader() {},
    end(raw) {
      this.body = JSON.parse(raw)
    },
  }
  const req = {
    headers: {
      'content-type': 'application/json',
      host: 'localhost',
      origin: 'https://elsewhere.invalid',
    },
    method: 'POST',
    setEncoding() {},
    async *[Symbol.asyncIterator]() {
      yield '{"q":"企鹅"}'
    },
  }
  await run(req, res)
  assert.equal(res.statusCode, 403)
  assert.equal(calls, 0)
  req.headers.origin = 'http://localhost'
  await run(req, res)
  assert.equal(calls, 1)
  assert.deepEqual(res.body.parts, demo('企鹅'))
})
