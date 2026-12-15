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
load.textContent = '梦屿 · 80%'
const extras = scene.children.filter(
  (o) => o.isGroup && !parts.some((p) => p.o === o) && o !== landscape,
)
const warm = new T.Color('#a15b71'),
  lit = new T.Color(2, 1.06, 0.32)
let last = 0,
  begin,
  enabled = false
function frame(ms) {
  begin ??= ms
  const t = (ms - begin) / 1000,
    dt = Math.min(t - last, 0.067)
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
  updates.forEach((fn) => fn(t, dt, night, r))
  if (!enabled) {
    parts.forEach(({ o, y }, i) => {
      const u = T.MathUtils.clamp((t - 0.48 - 0.154 * i) / 2.62, 0, 1)
      o.position.y = y - 22 * (1 - u) ** 3
      o.visible = u > 0
    })
    for (const o of extras)
      o.scale.setScalar(
        T.MathUtils.smoothstep(t, 3.1, 4.5) *
          (o.userData.baseScale ??= o.scale.x),
      )
    if (t >= 4.5) {
      enabled = true
      enable()
    }
  }
  composer.render(dt)
  if (!t) {
    load.textContent = '梦屿 · 100%'
    load.style.opacity = 0
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
