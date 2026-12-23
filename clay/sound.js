// Original score: 岛屿八音盒 (Island Music Box)
// G major · 80 BPM · 32-bar loop.
// Day: music-box arpeggio, soft flute melody, warm pad and a quiet shaker.
// Blue night: sparser arpeggio, darker pad and no shaker.
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16],
  BPM = 80,
  BEAT = 60 / BPM,
  BAR = BEAT * 4,
  LOOKAHEAD = 2.4,
  VOLUME = 0.62,
  LOOP = 32

const CHORDS = {
  G: { pad: [55, 59, 62, 66], arp: [67, 71, 74, 78], bass: 43 },
  Em: { pad: [52, 55, 59, 62], arp: [64, 67, 71, 74], bass: 40 },
  C: { pad: [48, 52, 55, 59], arp: [60, 64, 67, 71], bass: 36 },
  D: { pad: [50, 54, 57, 59], arp: [62, 66, 69, 71], bass: 38 },
  Dsus: { pad: [50, 55, 57, 62], arp: [62, 67, 69, 74], bass: 38 },
  Am: { pad: [45, 52, 55, 60], arp: [57, 64, 67, 72], bass: 45 },
  Bm: { pad: [47, 54, 57, 62], arp: [59, 66, 69, 74], bass: 47 },
  Cadd9: { pad: [48, 52, 55, 62], arp: [60, 64, 67, 74], bass: 36 },
}

// A (1–8) · B (9–16) · A' (17–24) · C (25–32)
const CHORD_NAMES = [
  'G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'Dsus',
  'Am', 'Bm', 'Cadd9', 'D', 'Em', 'C', 'Am', 'Dsus',
  'G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'Dsus',
  'Em', 'C', 'G', 'D', 'Am', 'Bm', 'Cadd9', 'Dsus',
]

// [midi pitch, beat in the bar, length in beats]
const MELODY = [
  // A
  [[71, 0, 1.5], [74, 1.5, 0.5], [76, 2, 1], [74, 3, 1]],
  [[71, 0, 1], [67, 1, 0.5], [71, 1.5, 0.5], [74, 2, 1.5], [71, 3.5, 0.5]],
  [[76, 0, 1.5], [74, 1.5, 0.5], [72, 2, 1], [76, 3, 1]],
  [[74, 0, 2], [78, 2, 0.5], [76, 2.5, 0.5], [74, 3, 1]],
  [[79, 0, 1.5], [78, 1.5, 0.5], [76, 2, 1], [74, 3, 1]],
  [[71, 0, 1], [74, 1, 0.5], [76, 1.5, 0.5], [79, 2, 1.5], [76, 3.5, 0.5]],
  [[76, 0, 1], [79, 1, 1], [81, 2, 0.5], [79, 2.5, 0.5], [76, 3, 1]],
  [[74, 0, 1.5], [76, 1.5, 0.5], [79, 2, 1], [81, 3, 1]],
  // B
  [[81, 0, 1], [79, 1, 0.5], [76, 1.5, 0.5], [72, 2, 1], [76, 3, 1]],
  [[74, 0, 1], [78, 1, 1], [81, 2, 1.5], [78, 3.5, 0.5]],
  [[79, 0, 1.5], [76, 1.5, 0.5], [74, 2, 1], [76, 3, 1]],
  [[78, 0, 1], [81, 1, 1], [79, 2, 0.5], [78, 2.5, 0.5], [76, 3, 1]],
  [[76, 0, 1.5], [74, 1.5, 0.5], [71, 2, 1], [74, 3, 1]],
  [[76, 0, 1], [79, 1, 1], [76, 2, 1.5], [74, 3.5, 0.5]],
  [[72, 0, 1], [76, 1, 0.5], [79, 1.5, 0.5], [76, 2, 1.5], [72, 3.5, 0.5]],
  [[74, 0, 1], [76, 1, 1], [74, 2, 2]],
  // A'
  [[74, 0, 1], [79, 1, 1], [83, 2, 1.5], [81, 3.5, 0.5]],
  [[79, 0, 1.5], [76, 1.5, 0.5], [74, 2, 1], [71, 3, 1]],
  [[72, 0, 1], [76, 1, 1], [79, 2, 1], [76, 3, 1]],
  [[78, 0, 1.5], [81, 1.5, 0.5], [83, 2, 1], [81, 3, 1]],
  [[79, 0, 1.5], [81, 1.5, 0.5], [83, 2, 1], [79, 3, 1]],
  [[76, 0, 1], [79, 1, 0.5], [83, 1.5, 0.5], [81, 2, 1], [79, 3, 1]],
  [[76, 0, 1], [79, 1, 1], [83, 2, 0.5], [81, 2.5, 0.5], [79, 3, 1]],
  [[81, 0, 1.5], [79, 1.5, 0.5], [76, 2, 1], [74, 3, 1]],
  // C
  [[71, 0, 1], [76, 1, 1], [79, 2, 1.5], [76, 3.5, 0.5]],
  [[76, 0, 1], [74, 1, 1], [72, 2, 1], [76, 3, 1]],
  [[74, 0, 1.5], [76, 1.5, 0.5], [79, 2, 1.5], [76, 3.5, 0.5]],
  [[78, 0, 1], [76, 1, 0.5], [74, 1.5, 0.5], [81, 2, 1], [78, 3, 1]],
  [[76, 0, 1], [79, 1, 1], [81, 2, 1], [79, 3, 0.5], [76, 3.5, 0.5]],
  [[78, 0, 1.5], [81, 1.5, 0.5], [83, 2, 1], [81, 3, 1]],
  [[79, 0, 1], [76, 1, 0.5], [74, 1.5, 0.5], [76, 2, 1], [79, 3, 1]],
  [[74, 0, 1], [76, 1, 1], [74, 2, 2]],
]

// Chord-tone arpeggio indices, one event per eighth note.
const ARP_DAY = [
  [0, -1, 1, 2, -1, 3, 2, 1],
  [0, 1, 2, 3, 2, 1, 2, 3],
  [0, -1, 1, 2, -1, 3, 2, 1],
  [3, 2, 1, 0, 1, 2, 3, 2],
]
const ARP_NIGHT = [0, -1, -1, 2, -1, -1, 3, -1]

// Voice levels, tuned against VOLUME so the mix stays in the background.
const PAD_LEVEL = 0.016,
  BASS_LEVEL = 0.062,
  ARP_LEVEL = 0.048,
  LEAD_LEVEL = 0.05

export const song = {
  title: '岛屿八音盒',
  bpm: BPM,
  chords: CHORD_NAMES,
  melody: MELODY,
}

let ctx,
  master,
  music,
  padFilter,
  air,
  bassBus,
  arpBus,
  leadBus,
  reverbReturn,
  delayReturn,
  leadWave,
  noise,
  timer,
  nextBar = 0,
  bar = 0,
  muted = false,
  night = false

const mtof = (midi) => 440 * 2 ** ((midi - 69) / 12)

function panTo(node, pan, dest) {
  if (ctx.createStereoPanner) {
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    node.connect(p).connect(dest)
  } else node.connect(dest)
}

function impulse(seconds, power) {
  const length = Math.floor(ctx.sampleRate * seconds),
    buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let smooth = 0
    for (let i = 0; i < length; i++) {
      smooth += (Math.random() * 2 - 1 - smooth) * 0.45
      data[i] = smooth * (1 - i / length) ** power
    }
  }
  return buffer
}

function send(from, to, amount) {
  const g = ctx.createGain()
  g.gain.value = amount
  from.connect(g).connect(to)
}

function setup() {
  ctx = new AudioContext()
  const now = ctx.currentTime

  master = ctx.createGain()
  master.gain.value = VOLUME
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -16
  compressor.knee.value = 16
  compressor.ratio.value = 2.5
  compressor.attack.value = 0.006
  compressor.release.value = 0.24
  master.connect(compressor).connect(ctx.destination)

  const fade = ctx.createGain()
  fade.gain.setValueAtTime(0, now)
  fade.gain.linearRampToValueAtTime(1, now + 2.4)
  air = ctx.createBiquadFilter()
  air.type = 'lowpass'
  air.Q.value = 0.4
  air.frequency.value = night ? 5200 : 11000
  music = ctx.createGain()
  music.gain.value = night ? 0.85 : 1
  music.connect(air).connect(fade).connect(master)

  const room = ctx.createConvolver()
  room.buffer = impulse(2.7, 2.4)
  const roomTone = ctx.createBiquadFilter()
  roomTone.type = 'lowpass'
  roomTone.frequency.value = 3400
  reverbReturn = ctx.createGain()
  reverbReturn.gain.value = night ? 0.5 : 0.36
  roomTone.connect(room).connect(reverbReturn).connect(music)

  const echo = ctx.createDelay(1.5)
  echo.delayTime.value = BEAT * 0.75
  const echoTone = ctx.createBiquadFilter()
  echoTone.type = 'lowpass'
  echoTone.frequency.value = 2400
  const echoFeedback = ctx.createGain()
  echoFeedback.gain.value = 0.3
  echo.connect(echoTone)
  echoTone.connect(echoFeedback).connect(echo)
  delayReturn = ctx.createGain()
  delayReturn.gain.value = night ? 0.26 : 0.2
  echoTone.connect(delayReturn).connect(music)

  bassBus = ctx.createGain()
  arpBus = ctx.createGain()
  leadBus = ctx.createGain()
  for (const bus of [bassBus, arpBus, leadBus]) bus.connect(music)

  padFilter = ctx.createBiquadFilter()
  padFilter.type = 'lowpass'
  padFilter.Q.value = 0.35
  padFilter.frequency.value = night ? 640 : 1100
  const padGain = ctx.createGain()
  padGain.gain.value = 0.95
  padFilter.connect(padGain).connect(music)
  const padLfo = ctx.createOscillator()
  padLfo.frequency.value = 0.055
  const padLfoDepth = ctx.createGain()
  padLfoDepth.gain.value = night ? 90 : 160
  padLfo.connect(padLfoDepth).connect(padFilter.frequency)
  padLfo.start()

  send(arpBus, roomTone, 0.4)
  send(leadBus, roomTone, 0.5)
  send(padFilter, roomTone, 0.18)
  send(arpBus, echo, 0.2)
  send(leadBus, echo, 0.12)

  const wave = new Float32Array(8)
  wave.set([0, 1, 0.28, 0.11, 0.05, 0.022, 0.01, 0.004])
  leadWave = ctx.createPeriodicWave(new Float32Array(8), wave)

  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  nextBar = now + 0.25
  bar = 0
  tick()
  timer = setInterval(tick, 250)
}

function tick() {
  if (!ctx || ctx.state === 'suspended') return
  const now = ctx.currentTime
  // Skip bars missed while the tab or device was in the background.
  if (nextBar < now - 0.05) {
    const skip = Math.ceil((now - nextBar) / BAR)
    nextBar += skip * BAR
    bar = (bar + skip) % LOOP
  }
  while (nextBar < now + LOOKAHEAD) {
    scheduleBar(bar, nextBar)
    bar = (bar + 1) % LOOP
    nextBar += BAR
  }
}

function scheduleBar(index, time) {
  const chord = CHORDS[CHORD_NAMES[index]],
    section = Math.floor(index / 8)

  for (const note of chord.pad) padNote(note, time)

  const bassPattern = night
    ? [[0, 2.2, 0], [2, 1.3, 0]]
    : [[0, 1.8, 0], [2, 1.05, 0], [3.5, 0.42, 7]]
  for (const [beat, length, offset] of bassPattern)
    bassNote(chord.bass + offset, time + beat * BEAT, length)

  const pattern = night
    ? ARP_NIGHT
    : ARP_DAY[index % ARP_DAY.length]
  const arpLevel = [0.9, 1, 1.05, 0.97][section] * (night ? 0.82 : 1)
  for (let j = 0; j < pattern.length; j++) {
    const step = pattern[j]
    if (step < 0) continue
    const velocity = j === 0 ? 1 : j % 2 ? 0.72 : 0.86
    arpNote(
      chord.arp[step],
      time + j * BEAT * 0.5 + (j % 2 ? 0.007 : 0),
      velocity * arpLevel,
      j % 2 ? 0.26 : -0.2,
    )
  }

  const leadLevel = [0.86, 1, 1.04, 0.94][section] * (night ? 0.9 : 1)
  for (const [pitch, beat, length] of MELODY[index])
    leadNote(pitch, time + beat * BEAT, length, leadLevel)

  if (!night && index >= 8)
    for (let j = 0; j < 4; j++)
      shaker(time + (j + 0.5) * BEAT, j % 2 ? 0.007 : 0.011)
}

function padNote(midi, time) {
  const length = BAR + 1.6
  for (const [detune, pan] of [[-4, -0.3], [4, 0.3]]) {
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = mtof(midi)
    osc.detune.value = detune
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(PAD_LEVEL, time + 0.8)
    env.gain.setValueAtTime(PAD_LEVEL, time + BAR - 0.06)
    env.gain.linearRampToValueAtTime(0, time + length)
    panTo(env, pan, padFilter)
    osc.connect(env)
    osc.start(time)
    osc.stop(time + length + 0.05)
  }
}

function bassNote(midi, time, beats) {
  const end = time + beats * BEAT,
    decay = Math.min(0.4, (end - time) * 0.65)
  const env = ctx.createGain()
  env.gain.setValueAtTime(0, time)
  env.gain.linearRampToValueAtTime(BASS_LEVEL, time + 0.045)
  env.gain.linearRampToValueAtTime(BASS_LEVEL * 0.66, time + decay)
  env.gain.setValueAtTime(BASS_LEVEL * 0.66, end)
  env.gain.linearRampToValueAtTime(0, end + 0.22)
  const sine = ctx.createOscillator()
  sine.type = 'sine'
  sine.frequency.value = mtof(midi)
  const tri = ctx.createOscillator()
  tri.type = 'triangle'
  tri.frequency.value = mtof(midi)
  const triGain = ctx.createGain()
  triGain.gain.value = 0.28
  sine.connect(env)
  tri.connect(triGain).connect(env)
  env.connect(bassBus)
  sine.start(time)
  tri.start(time)
  sine.stop(end + 0.3)
  tri.stop(end + 0.3)
}

function arpNote(midi, time, velocity, pan) {
  const freq = mtof(midi),
    decay = night ? 1.15 : 0.95
  const mix = ctx.createGain()
  panTo(mix, pan, arpBus)
  for (const [ratio, level, life] of [
    [1, 1, 1],
    [2, 0.22, 0.56],
    [3, 0.1, 0.34],
    [4.07, 0.05, 0.2],
  ]) {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = freq * ratio
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(ARP_LEVEL * velocity * level, time + 0.006)
    env.gain.exponentialRampToValueAtTime(0.0001, time + decay * life)
    osc.connect(env).connect(mix)
    osc.start(time)
    osc.stop(time + decay * life + 0.05)
  }
}

function leadNote(midi, time, beats, velocity) {
  const end = time + beats * BEAT,
    peak = LEAD_LEVEL * velocity
  const env = ctx.createGain()
  env.gain.setValueAtTime(0, time)
  env.gain.linearRampToValueAtTime(peak, time + 0.09)
  env.gain.linearRampToValueAtTime(peak * 0.84, time + 0.32)
  env.gain.setValueAtTime(peak * 0.84, end)
  env.gain.linearRampToValueAtTime(0, end + 0.6)
  const osc = ctx.createOscillator()
  osc.setPeriodicWave(leadWave)
  osc.frequency.value = mtof(midi)
  const vibrato = ctx.createOscillator()
  vibrato.frequency.value = 5.2
  const depth = ctx.createGain()
  depth.gain.setValueAtTime(0, time)
  depth.gain.linearRampToValueAtTime(3.5, time + 0.45)
  vibrato.connect(depth).connect(osc.detune)
  panTo(env, 0, leadBus)
  osc.connect(env)
  osc.start(time)
  vibrato.start(time)
  osc.stop(end + 0.65)
  vibrato.stop(end + 0.65)
}

function shaker(time, level) {
  const src = ctx.createBufferSource()
  src.buffer = noise
  const hp = ctx.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 5200
  const env = ctx.createGain()
  env.gain.setValueAtTime(0, time)
  env.gain.linearRampToValueAtTime(level, time + 0.004)
  env.gain.exponentialRampToValueAtTime(0.0001, time + 0.09)
  src.connect(hp).connect(env).connect(music)
  src.start(time, Math.random() * 0.6)
  src.stop(time + 0.12)
}

export function sound() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  setup()
}

export function tone(isNight) {
  night = !!isNight
  if (!ctx) return
  const now = ctx.currentTime
  padFilter.frequency.setTargetAtTime(night ? 620 : 1080, now, 1.1)
  air.frequency.setTargetAtTime(night ? 5200 : 11000, now, 1.1)
  reverbReturn.gain.setTargetAtTime(night ? 0.5 : 0.36, now, 1.1)
  delayReturn.gain.setTargetAtTime(night ? 0.26 : 0.2, now, 1.1)
  music.gain.setTargetAtTime(night ? 0.85 : 1, now, 1.1)
}

export function mute() {
  if (!ctx) {
    sound()
    return false
  }
  muted = !muted
  master.gain.setTargetAtTime(muted ? 0 : VOLUME, ctx.currentTime, 0.08)
  return muted
}

export function note(i, delay = 0) {
  if (!ctx || muted) return
  const time = ctx.currentTime + delay,
    freq = 392 * 2 ** (SCALE[i % SCALE.length] / 12)
  for (const [ratio, level, life] of [
    [1, 0.075, 2.6],
    [2, 0.025, 1.3],
    [3, 0.01, 0.8],
  ]) {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = freq * ratio
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(level, time + 0.018)
    env.gain.exponentialRampToValueAtTime(0.0001, time + life)
    osc.connect(env).connect(master)
    osc.start(time)
    osc.stop(time + life + 0.05)
  }
}
