import { cycle } from '../scene/world'
import { mute, sound, tone, note } from '../audio/sound'
import './style.css'
const paths = [
  'M3 12h2m3-5v10m4-14v18m4-14v10m3-5h2',
  'M4 10v4h4l5 4V6l-5 4H4m13 0 5 5m0-5-5 5',
  'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  'M2 16h20M5 20h14M6 14a6 6 0 0 1 12 0M12 2v3M3 6l2 2m14 0 2-2',
  'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
]
const icon = (i) =>
  '<svg width="23" height="23" viewBox="0 0 24 24"><path d="' +
  paths[i] +
  '"/></svg>'
document.body.insertAdjacentHTML(
  'beforeend',
  '<header>Dream <span>· 梦屿</span></header><footer><small>拖动旋转 · 滚轮缩放 · 点击探索</small><button aria-label="音效开关">' +
    icon(1) +
    '</button><button aria-label="切换昼夜">' +
    icon(2) +
    '</button></footer>',
)
const [audio, theme] = document.querySelectorAll('button')
audio.onclick = () => {
  audio.dataset.started = '1'
  audio.innerHTML = icon(+mute())
}
export function start() {
  sound()
  if (!audio.dataset.started) {
    audio.dataset.started = '1'
    audio.innerHTML = icon(0)
  }
}
theme.onclick = () => {
  start()
  const mode = cycle()
  tone(mode === 2)
  note(mode + 1)
  theme.innerHTML = icon(2 + mode)
  document.body.classList.toggle('dark', mode !== 0)
}
