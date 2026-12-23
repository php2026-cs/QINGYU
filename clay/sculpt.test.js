import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  applyEdits,
  buildSculpt,
  inspectSculpt,
  partNames,
  sculptQuality,
  solidPass,
  validSculpt,
  validateStrokes,
  visualLabel,
  visualPass,
  visualScore,
  voxelizeSculpt,
} from './sculpt.js'

const body = [0, 0, 0, 0.42, 0.4, 0.44, '#d9b8a0'],
  nose = [0, -0.02, 0.42, 0.08, 0.07, 0.08, '#bf7760'],
  color = (score) => ({
    identity: score,
    proportion: score,
    face: score,
    surface: score,
    color: score,
    allAngles: score,
  })

test('rich clay plans accept optional shapes and bounded local edits', () => {
  const plan = { name: '小人', parts: [body, nose], partNames: ['身体', '鼻子'] }
  assert.equal(validSculpt(plan.parts), true)
  const box = [0.2, 0.1, 0.2, 0.1, 0.12, 0.1, '#223344', 'box', [10, 20, 30]]
  assert.equal(validSculpt([box]), true)
  assert.equal(validSculpt([[0, 0, 0, 0.4, 0.4, 0.4, '#ffffff', 'torus', [0, 0, 0]]]), false)
  assert.equal(validSculpt([[0.99, 0, 0, 0.4, 0.4, 0.4, '#ffffff']]), false)
  assert.equal(validSculpt([[0, 0, 0, 0.01, 0.4, 0.4, '#ffffff']]), false)
  assert.equal(validSculpt([[0, 0, 0, 0.4, 0.4, 0.4, 'red']]), false)
  const edited = applyEdits(plan, [
    { index: 1, part: [0, 0.05, 0.42, 0.11, 0.08, 0.09, '#332211', 'cone', [0, 0, 0]], name: '新鼻子' },
  ])
  assert.deepEqual(edited.partNames, ['身体', '新鼻子'])
  assert.deepEqual(edited.parts[0], plan.parts[0])
  assert.notDeepEqual(edited.parts[1], plan.parts[1])
  assert.equal(plan.parts[1], nose)
  assert.equal(applyEdits(plan, [{ index: 2, part: nose }]), null)
  assert.equal(applyEdits(plan, [{ index: 0, part: body }, { index: 0, part: nose }]), null)
  assert.equal(applyEdits(plan, [{ index: 0, part: [0, 0, 0, 0.4, 0.4, 0.4, 'bad'] }]), null)
  assert.equal(applyEdits(plan, [{ index: 0, part: [0.8, 0, 0, 0.2, 0.2, 0.2, '#ffffff'] }]), null)
  assert.equal(applyEdits(plan, Array.from({ length: 9 }, () => ({ index: 0, part: nose }))), null)
  assert.deepEqual(partNames(undefined, plan.parts), ['部件0', '部件1'])
  assert.deepEqual(partNames(['x'.repeat(50)], plan.parts), ['x'.repeat(40), '部件1'])
})

test('rich clay voxelizer supports shapes, rotation and sculpt strokes', () => {
  const base = buildSculpt([body])
  const withNose = buildSculpt([body, nose])
  assert.ok(base.field instanceof Float32Array)
  assert.equal(base.field.length, 96 ** 3)
  assert.ok(voxelizeSculpt([[...body, 'box', [20, 30, 40]]]).field.some((v) => v > 0))
  const ring = voxelizeSculpt([[...body, 'ring', [20, 30, 40]]])
  assert.ok(ring.field.some((v) => v > 0))
  assert.ok(ring.field.some((v) => v < 0))
  const built = inspectSculpt(withNose)
  assert.equal(built.components, 1)
  assert.equal(built.edge, 0)
  assert.equal(solidPass(built), true)
  assert.ok(built.voxels > 0 && built.silhouettes.length === 3)
  assert.ok(sculptQuality(built) > 0.9)
  const withStroke = buildSculpt([body, nose], [
    { tool: '上色', p: [0, 0.2, 0.38], normal: [0, 0, 1], radius: 0.1, power: 0.8, color: '#223344' },
  ])
  assert.notDeepEqual(withStroke.rgb, withNose.rgb)
  assert.deepEqual(withStroke.field, withNose.field)
  const strokes = validateStrokes([
    { tool: '添泥', p: [5, 0, -5], normal: [0, 0, 0], radius: 99, power: -2, mirror: true },
    { tool: '不存在的工具', p: [0, 0, 0] },
    null,
  ])
  assert.equal(strokes.length, 1)
  assert.deepEqual(strokes[0].p, [0.9, 0, -0.9])
  assert.deepEqual(strokes[0].normal, [0, 0, 1])
  assert.equal(strokes[0].radius, 0.38)
  assert.equal(strokes[0].power, 0.15)
  assert.equal(strokes[0].mirror, true)
})

test('geometry inspection catches detached parts and wheel-edge contact', () => {
  const detached = [body, [0, 0, 0.8, 0.08, 0.08, 0.08, '#222222']]
  const report = inspectSculpt(buildSculpt(detached))
  assert.equal(report.components, 2)
  assert.ok(report.detached > 0)
  assert.equal(solidPass(report), false)
  const edgeModel = buildSculpt([[0.85, 0, 0, 0.13, 0.13, 0.13, '#222222']])
  const edgeReport = inspectSculpt(edgeModel)
  assert.ok(edgeReport.edge > 0)
  assert.equal(solidPass(edgeReport), false)
  assert.equal(solidPass(inspectSculpt({ field: new Float32Array(96 ** 3).fill(-1), rgb: new Uint8Array(96 ** 3 * 3) })), false)
})

test('visual acceptance needs all six independent scores of at least eight', () => {
  assert.equal(visualScore(color(8)), 8)
  assert.equal(visualScore({ ...color(8), face: undefined }), null)
  assert.equal(visualScore({ ...color(8), face: 11 }), null)
  assert.equal(visualPass(color(8)), true)
  assert.equal(visualPass({ ...color(10), face: 7 }), false)
  assert.equal(visualPass({ ...color(9), face: 8 }), true)
  assert.equal(visualPass({ ...color(9), face: 8, allAngles: 8 }, 8.8), false)
  assert.equal(visualPass({ ...color(9), face: 8, allAngles: 8 }, 8), true)
  assert.equal(visualLabel('passed'), 'AI 初稿视觉验收通过')
  assert.equal(visualLabel('rejected'), '视觉未通过 · 可编辑草稿')
  assert.equal(visualLabel('unreviewed'), '未完成视觉验收 · 可编辑草稿')
  assert.equal(visualLabel(null), '未完成视觉验收 · 可编辑草稿')
})

test('Rich model requests use the current page credential, keep image parts and expose review settings (mock)', async (t) => {
  const fish = await import('./deepseek.js')
  const secret = 'test-rich-request-key'
  let body, authorization
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    body = JSON.parse(options.body)
    authorization = options.headers.Authorization
    return new Response(
      JSON.stringify({
        choices: [
          { message: { content: JSON.stringify({ reply: '已审查', approved: true, scores: color(9) }) } },
        ],
      }),
      { status: 200 },
    )
  })
  t.after(() => fish.clearKey())
  fish.configure(secret, fish.defaultModel, true, true, 5)
  assert.equal(fish.settings().review, true)
  assert.equal(fish.settings().rounds, 5)
  const messages = [
    { role: 'system', content: 'only json' },
    {
      role: 'user',
      content: [
        { type: 'text', text: 'review these' },
        { type: 'image_url', image_url: { url: 'data:image/png;base64,AAAA', detail: 'high' } },
      ],
    },
  ]
  const out = await fish.requestModel(messages, { maxTokens: 1234, timeout: 5000 })
  assert.equal(out.approved, true)
  assert.equal(authorization, 'Bearer ' + secret)
  assert.equal(body.model, fish.defaultModel)
  assert.equal(body.max_tokens, 1234)
  assert.deepEqual(body.messages, messages)
  assert.equal(body.thinking.type, 'disabled')
  assert.equal(body.response_format.type, 'json_object')
  assert.equal(body.messages[1].content[1].image_url.url, 'data:image/png;base64,AAAA')
  assert(!JSON.stringify(fish.settings()).includes(secret))
  fish.configure(secret, fish.defaultModel, false, false, 1)
  assert.equal(fish.settings().review, false)
  assert.equal(fish.settings().rounds, 1)
  fish.clearKey()
  assert.equal(fish.connected(), false)
  // Visual-review preferences are not part of the secret and survive clearing.
  assert.equal(fish.settings().rounds, 1)
  await assert.rejects(() => fish.requestModel(messages), /尚未启用/)
})

test('Page wiring keeps the page-key entry and exposes visual review controls and draft status hooks', async () => {
  const { readFile } = await import('node:fs/promises')
  const source = (file) => readFile(new URL(file, import.meta.url), 'utf8')
  const html = await source('index.html'),
    studio = await source('studio.js'),
    connection = await source('connection.js'),
    editor = await source('editor.js')
  for (const id of ['api', 'connection', 'whale-key', 'whale-model', 'whale-memory', 'whale-review', 'whale-rounds', 'whale-test', 'whale-save', 'whale-clear'])
    assert(html.includes('id="' + id + '"'), 'index.html missing #' + id)
  for (const id of ['whale-config', 'chat', 'demo', 'whale-visual-status', 'use', 'trace', 'base', 'whale-replay', 'whale-learn', 'whale-image', 'whale-image-preview', 'whale-image-clear', 'whale-image-status'])
    assert(studio.includes('id="' + id + '"'), 'studio.js missing #' + id)
  assert(studio.includes('refineSculpt'))
  assert(studio.includes('replaySculpt'))
  assert(studio.includes('rememberSculpt'))
  assert(connection.includes('#whale-review') && connection.includes('#whale-rounds'))
  assert(editor.includes("clay-editor-visual-status"))
  assert(editor.includes('visualLabel'))
})
