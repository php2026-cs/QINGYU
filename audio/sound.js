let ctx,
  master,
  filter,
  muted = false
const pad = [],
  scale = [0, 2, 4, 7, 9, 12, 14, 16]
export function sound() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  ctx = new AudioContext()
  master = ctx.createGain()
  master.gain.value = 0.32
  master.connect(ctx.destination)
  filter = ctx.createBiquadFilter()
  filter.frequency.value = 540
  filter.connect(master)
  const fade = ctx.createGain()
  fade.gain.value = 0
  fade.gain.setTargetAtTime(1, ctx.currentTime, 1.8)
  fade.connect(filter)
  for (const [i, f] of [
    130.81,
    196,
    246.94 * 2 ** (2 / 12),
    329.63,
    440,
  ].entries()) {
    const o = ctx.createOscillator(),
      amp = ctx.createGain(),
      lfo = ctx.createOscillator(),
      depth = ctx.createGain()
    o.frequency.value = f
    amp.gain.value = 0.032
    lfo.frequency.value = 0.043 + 0.018 * i
    depth.gain.value = 0.02
    lfo.connect(depth).connect(amp.gain)
    o.connect(amp).connect(fade)
    o.start()
    lfo.start()
    pad.push(o)
  }
}
export function tone(night) {
  pad.forEach((o) =>
    o.detune.setTargetAtTime(night ? -1200 : 0, ctx.currentTime, 1.2),
  )
  if (filter)
    filter.frequency.setTargetAtTime(night ? 280 : 540, ctx.currentTime, 1)
}
export function mute() {
  if (!ctx) {
    sound()
    return false
  }
  muted = !muted
  master.gain.setTargetAtTime(muted ? 0 : 0.32, ctx.currentTime, 0.08)
  return muted
}
export function note(i, delay = 0) {
  if (!ctx || muted) return
  const t = ctx.currentTime + delay
  for (const partial of [1, 2, 3]) {
    const o = ctx.createOscillator(),
      a = ctx.createGain()
    o.frequency.value = 392 * 2 ** (scale[i % scale.length] / 12) * partial
    a.gain.setValueAtTime(0, t)
    a.gain.linearRampToValueAtTime(0.125 / partial ** 2, t + 0.024)
    a.gain.exponentialRampToValueAtTime(0.00001, t + 2.9 / partial)
    o.connect(a).connect(master)
    o.start(t)
    o.stop(t + 3)
  }
}
