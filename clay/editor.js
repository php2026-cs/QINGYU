import * as T from 'three'
import { brush, geometry, form, lump } from './clay'
import { saveFile } from './exports'
let engine
const material = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.82,
})
export function editor({ $, panel, dialog, model, title, save, reference }) {
  dialog(
    '造物工坊',
    `
 <div class="row"><input id="title" maxlength="32" placeholder="给作品起名"><button id="level">简单模式</button><button id="undo">撤销</button><button id="redo">重做</button></div>
 <div id="view"></div>
 <div id="tools" class="row"></div>
 <div class="row"><input id="paint" type="color" value="#e89775"><label>大小 <input id="radius" type="range" min="7" max="38" value="19"></label><label class="pro">力度 <input id="power" type="range" min="15" value="70"></label><label class="pro"><input type="checkbox" id="mirror">镜像</label><button id="fresh">新泥团</button></div>
 <p id="tip">左键捏造 · 拖空白处或右键旋转 · 滚轮缩放</p>
 <div class="row"><button id="finish" class="main">放入陈列柜</button><select id="format"><option>GLB</option><option>PNG</option><option>OBJ</option><option>STL</option><option>GIF</option></select><button id="export">导出</button></div>`,
  )
  panel.className = 'studio'
  $('#title').value = title
  const sc = new T.Scene(),
    cam = new T.PerspectiveCamera(38, 1, 0.1, 12)
  sc.background = new T.Color(0xe2e8e6)
  const sun = new T.DirectionalLight(0xfff5dd, 2.25)
  sun.position.set(2, 5, 4)
  sc.add(sun, new T.HemisphereLight(0xffffff, 0xffd4de, 1.86))
  const root = new T.Group(),
    mesh = new T.Mesh(geometry(model), material)
  root.add(mesh)
  sc.add(root)
  if (reference) {
    const ghost = new T.Mesh(
      geometry(reference),
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.29,
        depthWrite: false,
      }),
    )
    root.add(ghost)
  }
  engine ??= new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  })
  const view = engine.domElement
  $('#view').append(view)
  const draw = () => engine.render(sc, cam)
  function size() {
    const { clientWidth: w, clientHeight: h } = $('#view')
    engine.setPixelRatio(Math.min(2, devicePixelRatio))
    engine.setSize(w, h)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    draw()
  }
  cam.position.z = 2.94
  size()
  const observer = new ResizeObserver(size)
  observer.observe($('#view'))
  const undo = [],
    redo = []
  let tool = '添泥',
    drag
  function refresh() {
    mesh.geometry.dispose()
    mesh.geometry = geometry(model)
    $('#undo').disabled = !undo.length
    $('#redo').disabled = !redo.length
    const empty = !mesh.geometry.attributes.position.count
    $('#finish').disabled = $('#export').disabled = empty
    draw()
  }
  function record() {
    undo.push(structuredClone(model))
    if (undo.length > 18) undo.shift()
    redo.length = 0
  }
  function history(src, dest) {
    if (src.length) {
      dest.push(model)
      model = src.pop()
      refresh()
    }
  }
  $('#undo').onclick = () => history(undo, redo)
  $('#redo').onclick = () => history(redo, undo)
  $('#fresh').onclick = () => {
    record()
    model = form(lump)
    refresh()
  }
  function choose(name) {
    tool = name
    for (const b of $('#tools').children)
      b.classList.toggle('on', b.textContent === tool)
  }
  ;[
    '旋转',
    '添泥',
    '削减',
    '平滑',
    '上色',
    '拉伸',
    '按压',
    '刻线',
    '切平',
  ].forEach((name, i) => {
    const b = document.createElement('button')
    b.textContent = name
    if (i >= 5) b.className = 'pro'
    b.onclick = () => choose(name)
    $('#tools').append(b)
  })
  choose(tool)
  $('#level').onclick = () => {
    const pro = panel.classList.toggle('advanced')
    $('#level').textContent = pro ? '专业模式' : '简单模式'
    if (!pro) {
      choose('添泥')
      $('#mirror').checked = false
      $('#power').value = 70
    }
  }
  const ray = new T.Raycaster()
  function hit(e) {
    const b = view.getBoundingClientRect()
    ray.setFromCamera(
      {
        x: (2 * (e.x - b.left)) / b.width - 1,
        y: 1 - (2 * (e.y - b.top)) / b.height,
      },
      cam,
    )
    return ray.intersectObject(mesh)[0]
  }
  function stroke(h) {
    const r = +$('#radius').value / 100
    brush(
      model,
      mesh.worldToLocal(h.point),
      h.face.normal,
      tool,
      tool === '刻线' ? r * 0.42 : r,
      $('#power').value / 100,
      $('#paint').value,
      $('#mirror').checked,
    )
    refresh()
  }
  view.oncontextmenu = (e) => e.preventDefault()
  view.onpointerdown = (e) => {
    const h = tool !== '旋转' && !e.button && hit(e)
    drag = { x: e.x, y: e.y, rotate: !h }
    view.setPointerCapture(e.pointerId)
    if (h) {
      record()
      stroke(h)
    }
  }
  view.onpointermove = (e) => {
    if (!drag) return
    const dx = e.x - drag.x,
      dy = e.y - drag.y
    if (dx * dx + dy * dy < 5) return
    if (drag.rotate) {
      root.rotateOnWorldAxis(new T.Vector3(0, 1, 0), dx * 0.013)
      root.rotateOnWorldAxis(new T.Vector3(1, 0, 0), dy * 0.013)
      draw()
    } else {
      const h = hit(e)
      if (h) stroke(h)
    }
    drag.x = e.x
    drag.y = e.y
  }
  view.onpointercancel = view.onpointerup = () => (drag = null)
  view.onwheel = (e) => {
    e.preventDefault()
    cam.position.z = T.MathUtils.clamp(
      cam.position.z + e.deltaY * 0.003,
      1.4,
      5,
    )
    draw()
  }
  const name = () => $('#title').value.trim() || '无名小像'
  $('#finish').onclick = async (e) => {
    e.target.disabled = true
    try {
      await save(name(), model)
      panel.close()
    } catch {
      $('#tip').textContent = '保存失败，请检查浏览器存储空间或先导出'
      e.target.disabled = false
    }
  }
  $('#export').onclick = async (e) => {
    e.target.disabled = true
    try {
      await saveFile($('#format').value, name(), mesh, view, draw)
    } catch {
      if ($('#tip')) $('#tip').textContent = '导出失败，请尝试 GLB'
    } finally {
      e.target.disabled = false
    }
  }
  refresh()
  panel.onclose = () => {
    observer.disconnect()
    root.children.forEach((m) => {
      m.geometry.dispose()
      if (m !== mesh) m.material.dispose()
    })
    view.onpointerdown = view.onpointermove = view.onwheel = null
    panel.onclose = null
  }
}
