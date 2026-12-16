import * as T from 'three'
import { scene, atmosphere, cam } from './scene/world'
import { landscape } from './scene/landscape'
import { parts, updates, shine } from './objects/shapes'
import { lamp } from './objects/palace'
import { orbit } from './interaction/orbit'
import { play, enable } from './interaction/play'
import { start } from './ui/ui'
import { note } from './audio/sound'
import { composer, size } from './scene/post'
import './objects/life'

play(start, note)
size()
addEventListener('resize', size)

const load = document.querySelector('#load')
load.textContent = '梦屿 · 正在构建场景' // Build status is also reported if WebGL initialization fails
const extras = scene.children.filter(
  (o) => o.isGroup && !parts.some((p) => p.o === o) && o !== landscape,
)
const warm = new T.Color('#a15b71')
const lit = new T.Color(2, 1.06, 0.32)
const failedUpdates = new Set()
let last = 0
let begin
let enabled = false
let rendered = false

function frame(ms) {
  try {
    begin ??= ms
    const t = (ms - begin) / 1000
    const dt = Math.max(0, Math.min(t - last, 0.067))
    last = t

    const r = orbit(t, dt, (1 - Math.min(1, t / 5)) ** 3)
    const night = atmosphere(t, dt)
    const distance = cam.position.distanceTo({
      x: 2 * T.MathUtils.smoothstep(cam.aspect, 0.52, 1.1),
      y: 5,
      z: 0,
    })
    scene.fog.near = distance + 1
    scene.fog.far = distance + 41
    lamp.color.lerpColors(warm, lit, night)
    shine.color
      .set('#F7D488')
      .multiplyScalar(1.8 + night + 0.14 * Math.sin(t * 1.5))

    // A single faulty decorative animation must not stop the entire render loop.
    updates.forEach((fn) => {
      if (failedUpdates.has(fn)) return
      try {
        fn(t, dt, night, r)
      } catch (error) {
        failedUpdates.add(fn)
        console.error('[梦屿] 动画更新失败，已隔离该动画：', error)
      }
    })

    if (!enabled) {
      parts.forEach(({ o, y }, i) => {
        const u = T.MathUtils.clamp((t - 0.48 - 0.154 * i) / 2.62, 0, 1)
        o.position.y = y - 22 * (1 - u) ** 3
        o.visible = u > 0
      })
      for (const o of extras) {
        const baseScale = (o.userData.baseScale ??= o.scale.x)
        o.scale.setScalar(T.MathUtils.smoothstep(t, 3.1, 4.5) * baseScale)
      }
      if (t >= 4.5) {
        enabled = true
        enable()
      }
    }

    composer.render(dt)
    if (!rendered) {
      rendered = true
      load.textContent = '梦屿 · 100%'
      load.style.opacity = 0
      setTimeout(() => load.remove(), 1800)
    }
  } catch (error) {
    console.error('[梦屿] 渲染循环发生错误：', error)
    if (load) {
      load.textContent = '场景渲染遇到问题，请刷新页面或更换支持 WebGL 2 的浏览器'
      load.style.pointerEvents = 'auto'
      load.style.opacity = 1
    }
  } finally {
    requestAnimationFrame(frame)
  }
}

requestAnimationFrame(frame)
