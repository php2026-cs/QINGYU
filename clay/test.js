import { test } from 'node:test'
import assert from 'node:assert/strict'
import { form, brush, geometry, valid, lump } from './clay.js'
import { demo } from './designs.js'
import { spans, supported, annex } from './terrain.js'
import { Vector3 } from 'three'
import { song } from './sound.js'
import { analyzeClay } from './clay-stats.js'
test('soundtrack is a complete 32-bar phrase in G major', () => {
  const chords = new Set(['G', 'Em', 'C', 'D', 'Dsus', 'Am', 'Bm', 'Cadd9'])
  const scale = new Set([7, 9, 11, 0, 2, 4, 6])
  assert.equal(song.chords.length, 32)
  assert.equal(song.melody.length, 32)
  assert.ok(song.chords.every((c) => chords.has(c)))
  song.melody.forEach((notes, bar) => {
    let last = 0
    for (const [pitch, beat, length] of notes) {
      assert(scale.has(pitch % 12), `bar ${bar + 1} pitch ${pitch}`)
      assert.ok(beat >= last - 1e-9, `bar ${bar + 1} melody overlaps`)
      assert.ok(length > 0 && beat + length <= 4 + 1e-9)
      last = beat + length
    }
  })
})
test('6 radial spans and open void', () => {
  assert.equal(new Set(spans.map((s) => s.i + '-' + s.j)).size, 6)
  assert(spans.every((s) => s.j === 6))
  assert.equal(supported(-24, 0), false)
  for (const { p, ux, uz, len } of spans)
    for (let d = 0; d <= len; d += 0.08)
      assert(supported(p.x + ux * d, p.z + uz * d))
  assert.equal(supported(12, 4), false)
})
test('clay is usable: solid lumps sink, flat bases hold, rings float and sails catch wind', () => {
  const lumpStats = analyzeClay(form(lump))
  assert.equal(lumpStats.pass.float, false)
  assert.equal(lumpStats.pass.stable, false)
  assert.equal(lumpStats.pass.wind, false)

  const blank = () => ({
    field: new Float32Array(N ** 3).fill(-1),
    rgb: new Uint8Array(N ** 3 * 3),
  })
  const box = (x0, x1, y0, y1, z0, z1) => {
    const model = blank()
    for (let z = z0; z <= z1; z++)
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) model.field[x + y * N + z * N * N] = 1
    return model
  }
  const platform = analyzeClay(box(33, 63, 45, 49, 33, 63))
  assert.equal(platform.pass.stable, true)
  assert.equal(platform.pass.float, false)

  const plate = analyzeClay(box(28, 68, 20, 60, 46, 48))
  assert.equal(plate.pass.wind, true)
  assert.equal(plate.pass.stable, false)

  const ring = []
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    ring.push([
      0.46 * Math.sin(a),
      0,
      0.46 * Math.cos(a),
      0.17,
      0.3,
      0.17,
      '#ed9976',
    ])
  }
  assert.equal(analyzeClay(form(ring)).pass.float, true)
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

import { upgrade, N } from './clay.js'
import { bake, line } from './paint.js'
test('legacy 52³ save upgrades without modifying the original', () => {
  const old = {
    field: new Float32Array(52 ** 3).fill(-1),
    rgb: new Uint8Array(3 * 52 ** 3).fill(134),
  }
  old.field[26 + 26 * 52 + 26 * 52 ** 2] = 0.5
  const upgraded = upgrade(old)
  assert.equal(old.field.length, 52 ** 3)
  assert.equal(upgraded.field.length, N ** 3)
  const center = (N ** 3 + N ** 2 + N) / 2
  assert.equal(upgraded.field[center], 0.5)
  assert.equal(upgraded.rgb[3 * center], 134)
  assert.equal(upgrade(upgraded), upgraded)
})
test('interpolated stroke colours survive baking and leave geometry intact', () => {
  const m = form(lump),
    geo = geometry(m)
  const from = new Vector3(-0.12, 0, 0.515),
    to = new Vector3(0.12, 0, 0.515)
  line(m, from, to, 0.043, 1, '#000000', false, true)
  const baked = bake(geo, structuredClone(m), true)
  assert.ok(baked.attributes.position.count > geo.attributes.position.count)
  const { position, color } = baked.attributes
  let black = 0,
    behind = 0
  for (let i = 0; i < position.count; i++)
    if (
      Math.abs(position.getX(i)) < 0.03 &&
      Math.abs(position.getY(i)) < 0.01 &&
      color.getX(i) < 0.01
    ) {
      if (position.getZ(i) > 0) black++
      else behind++
    }
  assert.ok(black > 0)
  assert.equal(behind, 0)
})
import { solid, step } from './physics.js'
test('low clay bridges are walked onto and the reward islet is supported', () => {
  assert.ok(supported(annex.x, annex.z))
  solid(20, 20, 1, 0.2, 1, 0)
  const p = new Vector3(20, 0, 18.2),
    v = new Vector3(0, 0, 4)
  for (let i = 0; i < 25; i++) step(p, v, 0.013, 0.34)
  assert.ok(Math.abs(p.y - 0.2) < 1e-6)
  assert.ok(p.z > 19)
})
test('wall sliding, jump landing and bouncing off a rotated box', () => {
  solid(0, 0, 2, 0.7, 0.5, Math.PI / 2)
  const p = new Vector3(1, 0, 0),
    v = new Vector3(-5, 0, 1)
  for (let i = 0; i < 10; i++) step(p, v, 0.01, 0.3, 0.4)
  assert(p.x >= 0.8 - 1e-6 && p.z > 0 && v.x > 0)
  p.set(0, 1, 0)
  v.set(0, -3, 0)
  for (let i = 0; i < 20; i++) step(p, v, 0.01, 0.3)
  assert.equal(p.y, 0.7)
  p.set(12, 0, 4)
  step(p, v, 0.01, 0.3)
  assert(p.y < 0)
})

import { addCourts, courtLocation } from './court-paths.js'
import { local } from './terrain.js'

test('Blender routes connect both staircases, each summit and the two levels of the north bridge', () => {
  addCourts()
  function walk(i, x, z, waypoints) {
    const [a, b] = local(i, x, z),
      p = new Vector3(a, 0, b)
    for (const [u, w, top] of waypoints) {
      const [tx, tz] = local(i, u, w)
      const v = new Vector3(tx - p.x, 0, tz - p.z)
      const frames = Math.ceil(v.length() / 0.05)
      v.multiplyScalar(100 / frames)
      for (let f = 0; f < frames; f++) step(p, v, 0.01, 0.34)
      v.x = v.z = 0
      for (let f = 0; f < 35; f++) step(p, v, 0.01, 0.34)
      const msg = JSON.stringify({ i, u, w, top, p })
      assert(Math.hypot(p.x - tx, p.z - tz) < 0.05, msg)
      assert(Math.abs(p.y - top) < 0.01, msg)
      if (top > 0) assert.ok(courtLocation(p), msg)
    }
  }
  for (let i = 0; i < 6; i++)
    walk(i, 6.72, 3.9, [
      [6.72, -4.8, 3.6],
      [6.72, -12.12, 6],
      [0, -12.12, 6],
      [0, -20.54, 8.4],
      [0, -12.12, 6],
      [-6.72, -12.12, 6],
      [-6.72, 3.9, 0],
    ])
  walk(6, 3.75, -5.65, [
    [3.75, -13.4, 4],
    [0, -13.4, 4],
    [-6.72, -13.4, 4],
    [-6.72, -7.62, 6.4],
    [0, -7.62, 6.4],
    [6.72, -7.62, 6.4],
    [6.72, -13.4, 4],
    [0, -13.4, 4],
    [-3.75, -13.4, 4],
    [-3.75, -5.65, 0],
  ])
  walk(6, 0, -6, [
    [0, -13.4, 0],
    [0, -17, 0],
  ])
})

test('Pages keeps the DeepSeek settings entry in both navigation and chat', async () => {
  const { readFile } = await import('node:fs/promises')
  const source = (file) => readFile(new URL(file, import.meta.url), 'utf8')
  const html = await source('index.html')
  assert.match(html, /<nav>[\s\S]*id="api"[\s\S]*<\/nav>/)
  assert.match(html, /type="password"\s+id="whale-key"/)
  for (const id of ['whale-test', 'whale-save', 'whale-clear'])
    assert.ok(html.includes('id="' + id + '"'))
  assert.match(await source('studio.js'), /id="whale-config"/)
})

test('Direct DeepSeek uses only the official endpoint and opt-in context (mock)', async (t) => {
  const fish = await import('./deepseek.js')
  const secret = 'test-only-in-memory'
  const payload = {
    q: '小兔',
    history: [['测试', '回信']],
    works: ['纸船'],
    likes: ['青瓷'],
  }
  const sent = []
  t.after(() => fish.clearKey())
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://api.deepseek.com/chat/completions')
    assert.equal(init.redirect, 'error')
    assert.equal(init.headers.Authorization, 'Bearer ' + secret)
    assert(!init.body.includes(secret))
    const body = JSON.parse(init.body)
    sent.push(JSON.parse(body.messages[1].content))
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              reply: '小兔来了',
              parts: [[1]],
              memory: '',
            }),
          },
        },
      ],
    })
  })
  await fish.testKey(secret, fish.defaultModel, new AbortController())
  assert.equal(fish.connected(), false)
  assert.deepEqual(sent[0], { q: '连接测试' })
  fish.configure(secret, fish.defaultModel, false)
  const reply = await fish.askFish('whale', payload)
  assert.equal(reply.parts, null)
  assert.deepEqual(sent[1], { q: payload.q })
  fish.configure('', fish.defaultModel, true)
  await fish.askFish('whale', payload)
  assert.deepEqual(sent[2], payload)
  assert(!JSON.stringify(fish.settings()).includes(secret))
  fish.clearKey()
  assert.equal(fish.connected(), false)
  assert.throws(() => fish.configure('', fish.defaultModel, false))
})

test('Direct connection errors do not echo provider details or credentials (mock)', async (t) => {
  const fish = await import('./deepseek.js')
  const mockKey = 'test-in-memory-only'
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(mockKey, { status: 401 }),
  )
  await assert.rejects(
    fish.testKey(mockKey, fish.defaultModel, new AbortController()),
    (e) => {
      assert.match(fish.describeError(e), /无效/)
      assert(!fish.describeError(e).includes(mockKey))
      return true
    },
  )
})
