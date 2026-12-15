import { cam, renderer } from '../scene/world'
import { MathUtils } from 'three'
const { clamp, lerp } = MathUtils,
  canvas = renderer.domElement,
  points = new Map()
let yaw = 0.59,
  pitch = 0.595,
  r = 37,
  a = yaw,
  b = pitch,
  d = r,
  down,
  drag,
  moved,
  awake = performance.now(),
  idle = 0
const wake = () => (awake = performance.now())
const span = () => {
  const [u, v] = points.values()
  return Math.hypot(u.x - v.x, u.y - v.y)
}
export function controls({ pick, hover, click, sound }) {
  canvas.onpointerdown = (e) => {
    wake()
    sound()
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId, e)
    down = e
    moved = points.size > 1
    drag = moved ? null : pick(e)?.drag
  }
  canvas.onpointermove = (e) => {
    wake()
    if (!points.has(e.pointerId)) {
      hover(pick(e))
      return
    }
    const old = points.get(e.pointerId),
      s = points.size === 2 ? span() : 0
    points.set(e.pointerId, e)
    if (s && span() > 1) {
      d = clamp((d * s) / Math.max(1, span()), 16, 46)
      return
    }
    const dx = e.x - old.x,
      dy = e.y - old.y
    if (Math.hypot(e.x - down.x, e.y - down.y) > 4) moved = true
    if (drag) {
      drag(dx - dy)
      return
    }
    a -= dx * 0.005
    b = clamp(b + dy * 0.004, 0.26, 1.09)
  }
  canvas.onpointerup = (e) => {
    points.delete(e.pointerId)
    if (drag) drag(0, true)
    else if (!moved) click(pick(e))
    drag = null
  }
  canvas.onpointercancel = (e) => {
    points.delete(e.pointerId)
    drag = null
    moved = true
  }
  canvas.onpointerleave = () => hover(null)
  canvas.onwheel = (e) => {
    e.preventDefault()
    wake()
    d = clamp(d + e.deltaY * 0.019, 16, 46)
  }
}
export function orbit(t, dt, entry) {
  const k = 1 - Math.exp(-dt * 6)
  idle = lerp(
    idle,
    Number(!points.size && performance.now() - awake > 8500),
    k * 0.32,
  )
  a += idle * dt * 0.015
  yaw = lerp(yaw, a, k)
  pitch = lerp(pitch, b, k)
  r = lerp(r, d, k)
  const radius =
      (r + entry * 14) * Math.max(1, Math.min(2.52, 0.94 / cam.aspect)),
    h = pitch + idle * 0.012 * Math.sin(t * 0.48)
  const cx = 2 * MathUtils.smoothstep(cam.aspect, 0.52, 1.1)
  cam.position
    .setFromSphericalCoords(radius, Math.PI / 2 - h, yaw)
    .add({ x: cx, y: 5, z: 0 })
  cam.lookAt(cx, 5, 0)
  return r
}
