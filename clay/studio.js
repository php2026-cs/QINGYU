import * as T from 'three'
import { askFish, connected, describeError } from './deepseek'
import { editor } from './editor'
import { bake } from './paint'
import { form, lump, geometry, valid } from './clay'
import { demo } from './designs'
import { analyzeClay } from './clay-stats'
import {
  generateSculpt,
  loadReferenceImage,
  rememberedSculpts,
  refineSculpt,
  rememberSculpt,
  replaySculpt,
} from './sculpt-ai'
import {
  buildSculpt,
  inspectSculpt,
  partNames,
  solidPass,
  visualLabel,
} from './sculpt'
const key = 'clay-isles-v1'
const credits = `<details><summary>大肥鱼 · 模型署名</summary>非官方同人角色 <a href="https://www.bilibili.com/opus/1231977657712771073">溟月 · 上善无形</a>，<a href="https://t.bilibili.com/1231980045693616162">女仆版 · ZipZipPipe</a>，<a href="https://github.com/PekolandBBQ/Deepseek-Dafeiyu-Chibi-3D-Model">Q 版模型 · PekolandBBQ</a>。原始文件未改动，游戏实时控制姿态与表情。参考 merzlin 的 shenshen 桌宠。<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>，仅限非商业使用。</details>`
export function setupStudio({
  $,
  panel,
  dialog,
  tell,
  cabinet,
  note,
  openConnection,
}) {
  let data = JSON.parse(localStorage.getItem(key) || 'null') || {
    clay: 0,
    history: [],
    likes: [],
    page: 0,
  }
  const persist = () => localStorage.setItem(key, JSON.stringify(data))
  let entries = [],
    pending = false,
    proposal,
    aiDraft = null,
    referenceImage = '',
    referenceEpoch = 0
  const db = new Promise((resolve, reject) => {
    const req = indexedDB.open(key, 1)
    req.onupgradeneeded = () =>
      req.result.createObjectStore('works', { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  async function store(verb, ...args) {
    const base = await db
    return new Promise((resolve, reject) => {
      const tx = base.transaction(
        'works',
        verb === 'getAll' ? 'readonly' : 'readwrite',
      )
      const req = tx.objectStore('works')[verb](...args)
      tx.oncomplete = () => resolve(req.result)
      tx.onabort = () => reject(tx.error)
    })
  }
  const shelf = new T.Group()
  cabinet.add(shelf)
  const mat = new T.MeshStandardMaterial({ vertexColors: true })
  const pageCount = () => Math.max(1, Math.ceil(entries.length / 9))
  function display() {
    for (const m of shelf.children) m.geometry.dispose()
    shelf.clear()
    const page = entries.slice(data.page * 9, data.page * 9 + 9)
    page.forEach(({ model }, i) => {
      const geo = bake(geometry(model), model)
      geo.computeBoundingBox()
      const span = geo.boundingBox.getSize(new T.Vector3())
      const scale = 0.74 / Math.max(span.x, span.y, span.z)
      geo.center()
      const o = new T.Mesh(geo, mat)
      o.scale.setScalar(scale)
      o.position.set(
        ((i % 3) - 1) * 1.06,
        0.25 + Math.floor(i / 3) * 0.94 + (span.y * scale) / 2,
        0.07,
      )
      shelf.add(o)
    })
    return page
  }
  const loaded = store('getAll')
    .then((list) => {
      entries = list.sort((a, b) => b.time - a.time)
      data.page = Math.min(data.page, pageCount() - 1)
      display()
    })
    .catch(() => tell('存档不可用，仍可导出模型'))
  function dig() {
    data.clay++
    persist()
    note(4, 0.11)
    tell('挖到一块黏土！去右边的陶轮试试吧')
  }
  function grant(amount) {
    data.clay += amount
    persist()
    return data.clay
  }
  function edit(
    model,
    title,
    id,
    reference,
    paid = false,
    visualStatus = null,
  ) {
    if (paid && !data.clay) {
      tell('先去左边挖一块黏土')
      panel.close()
      return
    }
    editor({
      $,
      panel,
      dialog,
      model: structuredClone(model),
      title,
      reference,
      visualStatus,
      save: async (name, model) => {
        await loaded
        const stats = analyzeClay(model)
        const work = {
          name,
          model: structuredClone(model),
          id: id || crypto.randomUUID(),
          time: Date.now(),
          stats,
        }
        await store('put', work)
        if (paid) data.clay--
        entries = [work, ...entries.filter((o) => o.id !== id)]
        data.page = 0
        persist()
        display()
        window.dispatchEvent(new Event('clay-work-saved'))
        note(5)
        note(7, 0.24)
        tell('「' + name + '」已放进陈列柜')
      },
    })
  }
  function work() {
    edit(form(lump), '', null, null, true)
  }
  async function gallery() {
    await loaded
    dialog(
      '我的陈列柜',
      '<div id="list"></div><div class="row"><button id="prev">上一柜</button><span id="number"></span><button id="next">下一柜</button></div><p class="sub">点击作品重新编辑或导出。存档仅在本机当前浏览器可见。</p>',
    )
    function show() {
      const items = display()
      $('#number').textContent = data.page + 1 + ' / ' + pageCount()
      $('#prev').disabled = !data.page
      $('#next').disabled = data.page === pageCount() - 1
      $('#list').textContent = items.length
        ? ''
        : '还没有作品。先挖一块泥，试着捏出第一件小像吧。'
      items.forEach((w, i) => {
        const b = document.createElement('button')
        b.textContent =
          data.page * 9 +
          i +
          1 +
          ' · ' +
          w.name +
          '　' +
          new Date(w.time).toLocaleDateString()
        b.onclick = () => edit(w.model, w.name, w.id)
        $('#list').append(b)
      })
      persist()
    }
    $('#prev').onclick = () => {
      data.page--
      show()
    }
    $('#next').onclick = () => {
      data.page++
      show()
    }
    show()
  }
  function home() {
    dialog(
      '鲸尾小屋 · 大肥鱼的日记',
      '<p id="diary"></p><p id="likes"></p><button id="forget">清除对话记忆</button><p class="sub">只清除聊天和喜好，保留作品。启用云端对话后会向 DeepSeek 发送提问。直连时可自行选择是否附带记忆。</p>' +
        credits,
    )
    $('#diary').textContent = entries.length
      ? '你做的 ' +
        entries.length +
        ' 件作品我都记得。最近的是「' +
        entries[0].name +
        '」。'
      : '我在等你把第一件作品带回来呢。'
    $('#likes').textContent =
      data.likes.join(' · ') || '告诉我你喜欢什么，我会记住的。'
    $('#forget').disabled = pending
    $('#forget').onclick = () => {
      if (confirm('清空本机的对话和喜好？')) {
        data.likes = []
        data.history = []
        proposal = null
        aiDraft = null
        persist()
        home()
      }
    }
  }
  const draftStatus = (parts) =>
    aiDraft && parts && JSON.stringify(parts) === JSON.stringify(aiDraft.plan.parts)
      ? aiDraft.visualStatus
      : null
  function renderChat() {
    if (!panel.open || !$('#chat')) return
    const log = $('#chat')
    log.replaceChildren()
    const add = (text, me = false) => {
      const p = document.createElement('p')
      p.textContent = text
      if (me) p.className = 'me'
      log.append(p)
    }
    if (!data.history.length)
      add('来啦！今天想捏点什么？你也可以先让我捏个样子。')
    for (const [q, a] of data.history) {
      add(q, true)
      if (a) add(a)
    }
    if (pending) add('让我想想…')
    $('#send').disabled = pending
    $('#demo').hidden = !proposal || pending
    const status = draftStatus(proposal),
      badge = $('#whale-visual-status')
    if (badge) {
      badge.hidden = !status
      badge.dataset.visualStatus = status || ''
      badge.textContent = status ? visualLabel(status) : ''
    }
    if ($('#use'))
      $('#use').textContent =
        status && status !== 'passed' ? '打开草稿继续捏' : '接手示范'
    for (const selector of ['#whale-replay', '#whale-learn']) {
      const button = $(selector)
      if (button) button.disabled = !aiDraft || !status
    }
    log.scrollTop = log.scrollHeight
  }
  async function ask(q) {
    if (!q || pending) return
    pending = true
    proposal = null
    const history = data.history.slice(-5)
    const pair = [q, '']
    data.history.push(pair)
    data.history = data.history.slice(-32)
    if (/我喜欢|我叫|我最爱|记住/.test(q)) data.likes.push(q.slice(0, 100))
    renderChat()
    await loaded
    const works = entries.slice(0, 10).map((w) => w.name)
    try {
      if (connected()) {
        pair[1] = '云端 · 正在捏制主体，请稍候…'
        renderChat()
        const usable = history.filter(
          ([, answer]) =>
            typeof answer === 'string' &&
            answer &&
            !/^(离线 · |云端连接失败|云端请求或建模失败|本次创作失败|作品未通过实体连接验收)/.test(
              answer,
            ),
        )
        const out = await generateSculpt({
          q,
          history: usable,
          works,
          likes: data.likes.slice(-8),
          reference: referenceImage,
          draft: aiDraft?.plan ?? null,
        })
        if (typeof out.reply !== 'string') throw Error('模型回复格式不正确。')
        if (typeof out.memory === 'string' && out.memory.trim())
          data.likes.push(out.memory.slice(0, 120))
        if (!Array.isArray(out.parts)) {
          pair[1] = '云端 · ' + out.reply
          if (aiDraft) proposal = structuredClone(aiDraft.plan.parts)
          return
        }
        const plan = {
          name:
            typeof out.name === 'string' && out.name.trim()
              ? out.name.trim().slice(0, 80)
              : 'AI 作品',
          parts: out.parts,
          partNames: partNames(out.partNames, out.parts),
          strokes: Array.isArray(out.strokes) ? out.strokes : [],
        }
        let nextModel = buildSculpt(plan.parts, plan.strokes),
          report = inspectSculpt(nextModel)
        if (!report.voxels) {
          plan.strokes = []
          nextModel = buildSculpt(plan.parts, [])
          report = inspectSculpt(nextModel)
          if (!report.voxels) throw Error('生成的模型是空的。')
        }
        pair[1] = '云端 · 正在检查九视角及局部特写…'
        renderChat()
        const checked = await refineSculpt(q, plan, nextModel, {
            reference: referenceImage,
          }),
          finalPlan = {
            ...checked.plan,
            name: checked.plan.name || plan.name,
            partNames: partNames(checked.plan.partNames, checked.plan.parts),
            strokes: Array.isArray(checked.plan.strokes)
              ? checked.plan.strokes
              : [],
          }
        if (!solidPass(checked.report)) {
          pair[1] =
            '作品未通过实体连接验收（' +
            checked.report.components +
            ' 个连通块）。' +
            (checked.log?.length ? checked.log.join('；') + '。' : '') +
            '请重新生成或调整需求。'
          if (aiDraft) proposal = structuredClone(aiDraft.plan.parts)
          return
        }
        aiDraft = {
          plan: structuredClone(finalPlan),
          model: checked.model,
          report: checked.report,
          visualStatus: checked.visualStatus,
          log: checked.log || [],
        }
        proposal = structuredClone(finalPlan.parts)
        pair[1] =
          '云端 · ' +
          out.reply +
          '（' +
          visualLabel(aiDraft.visualStatus) +
          '，实体连通块 ' +
          checked.report.components +
          ' 个）' +
          (aiDraft.log.length ? ' · ' + aiDraft.log.join('；') : '') +
          '（已生成 ' +
          finalPlan.parts.length +
          ' 个黏土部件、' +
          finalPlan.strokes.length +
          ' 道塑形工序，点击下方按钮查看）'
        return
      }
      const out = await askFish('whale', {
        q,
        history,
        works,
        likes: data.likes.slice(-8),
      })
      if (out.offline) throw Error()
      if (typeof out.reply !== 'string') throw Error()
      pair[1] = out.reply
      if (out.memory) data.likes.push(out.memory)
      if (valid(out.parts)) proposal = out.parts
    } catch (e) {
      if (connected() && aiDraft) {
        proposal = structuredClone(aiDraft.plan.parts)
        pair[1] =
          '本次创作失败：' +
          describeError(e) +
          '。已保留上一件作品，可以重新尝试。'
      } else {
        proposal = demo(q)
        pair[1] =
          (connected() ? describeError(e) + ' ' : '') +
          '离线 · ' +
          (proposal
            ? '我捏好啦，打开示范就能接着改。'
            : /作品|陈列/.test(q) && works.length
              ? '柜里有「' + works.join('」、「') + '」。'
              : data.likes.length
                ? '小本子上记着「' +
                  data.likes.at(-1) +
                  '」。我还能示范兔子、企鹅和小鲸鱼。'
                : '我能用本地模板捏兔子、企鹅和小鲸鱼。自由对话需要连接 DeepSeek。')
      }
    } finally {
      document.body.dataset.speaking = performance.now() + 2400
      pending = false
      data.likes = [...new Set(data.likes)].slice(-24)
      persist()
      renderChat()
      note(4)
    }
  }
  function chat() {
    dialog(
      '大肥鱼',
      `<div class="whale-toolbar"><button type="button" id="whale-config" aria-haspopup="dialog">${connected() ? 'API Key · 已启用' : '设置 API Key'}</button></div>
 <div id="chat"></div>
 <div id="demo" hidden>
   <p id="whale-visual-status" class="sub visual-status" role="status" hidden></p>
   <div class="row"><button type="button" class="main" id="use">接手示范</button><button type="button" id="trace">临摹</button><button type="button" id="base">半成品</button><button type="button" id="whale-replay">观看制作</button><button type="button" id="whale-learn">认可并记住</button></div>
 </div>
 <div class="row" id="ideas"><button type="button">围巾企鹅</button><button type="button">小兔</button><button type="button">小鲸鱼</button></div>
 <form id="ask" class="whale-composer">
   <div class="whale-attachment"><label class="whale-upload">＋ 参考图<input id="whale-image" type="file" accept="image/jpeg,image/png,image/webp,image/gif"></label><button type="button" id="whale-image-clear" hidden>移除</button><img id="whale-image-preview" alt="参考图预览" hidden><span id="whale-image-status"></span></div>
   <div class="whale-send-row"><input id="q" maxlength="300" placeholder="我想捏……" autocomplete="off"><button class="main" id="send" type="submit">发送</button></div>
 </form>
 <p class="sub">参考图只在本页保留，发送时传给 DeepSeek。自动视觉审查会把九视角总览、局部特写和编号分割图也发给同一个模型，可能产生更多费用；可在 API Key 设置里调整。记忆保存在本机，离线可用 3 种示范。</p>${credits}`,
    )
    panel.classList.add('whale-chat')
    $('#whale-config').onclick = openConnection
    $('#ask').onsubmit = (e) => {
      e.preventDefault()
      const q = $('#q').value.trim()
      $('#q').value = ''
      if (/^sk-[a-zA-Z0-9_-]{12,}$/.test(q)) {
        openConnection()
        $('#whale-status').textContent =
          '请把密钥粘贴到 API Key 一栏，聊天中未保存。'
        return
      }
      ask(q)
    }
    for (const b of $('#ideas').children)
      b.onclick = () => ask('帮我捏一只' + b.textContent)
    $('#use').onclick = () => {
      if (!proposal) return
      const status = draftStatus(proposal)
      if (status && aiDraft)
        edit(
          aiDraft.model,
          aiDraft.plan.name || 'AI 作品',
          null,
          null,
          false,
          status,
        )
      else edit(form(proposal), '')
    }
    $('#trace').onclick = () => {
      if (!proposal) return
      const status = draftStatus(proposal)
      edit(
        form(lump),
        '',
        null,
        status && aiDraft ? aiDraft.model : form(proposal),
        true,
      )
    }
    $('#base').onclick = () => {
      if (!proposal) return
      const subset = proposal.slice(
        0,
        Math.max(1, Math.ceil(proposal.length * 0.35)),
      )
      edit(draftStatus(proposal) ? buildSculpt(subset, []) : form(subset), '')
    }
    $('#whale-replay').onclick = () => {
      if (aiDraft && draftStatus(proposal)) replaySculpt(panel, aiDraft.plan)
      else tell('先让大肥鱼生成一件作品，再观看制作过程。')
    }
    $('#whale-learn').onclick = () => {
      if (aiDraft && draftStatus(proposal)) {
        rememberSculpt(aiDraft.plan)
        $('#whale-learn').textContent =
          '已记住 · ' + rememberedSculpts().length + ' 件'
        tell('已记住这个做法。')
      } else tell('先生成一件云端草稿，再认可并记住。')
    }
    const imageInput = $('#whale-image'),
      preview = $('#whale-image-preview'),
      imageStatus = $('#whale-image-status'),
      imageClear = $('#whale-image-clear')
    const showReference = () => {
      preview.hidden = !referenceImage
      imageClear.hidden = !referenceImage
      if (referenceImage) preview.src = referenceImage
      else preview.removeAttribute('src')
      imageStatus.textContent = referenceImage
        ? '参考图已就绪 · 发送时传给 DeepSeek'
        : '可选参考图（仅在本页保留，发送时传给 DeepSeek，最大 12MB）。'
    }
    showReference()
    imageInput.onchange = async () => {
      const file = imageInput.files?.[0]
      if (!file) return
      const epoch = ++referenceEpoch
      imageStatus.textContent = '正在处理参考图…'
      try {
        const data = await loadReferenceImage(file)
        if (epoch === referenceEpoch) {
          referenceImage = data
          showReference()
        }
      } catch (error) {
        if (epoch === referenceEpoch)
          imageStatus.textContent = error?.message || '参考图读取失败。'
      } finally {
        if (epoch === referenceEpoch) imageInput.value = ''
      }
    }
    imageClear.onclick = () => {
      referenceEpoch++
      referenceImage = ''
      imageInput.value = ''
      showReference()
    }
    renderChat()
  }
  // Saved works are shared with the trial court. Older records are analysed
  // lazily and written back once, so existing saves keep working untouched.
  const works = {
    async list() {
      await loaded
      return entries
    },
    async stats(work) {
      if (work.stats?.version === 1) return work.stats
      const stats = analyzeClay(work.model)
      if (stats) {
        work.stats = stats
        await store('put', work)
      }
      return stats
    },
  }
  return {
    chat,
    dig,
    gallery,
    work,
    home,
    stock: () => data.clay,
    grant,
    works,
  }
}
