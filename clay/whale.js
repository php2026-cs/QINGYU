import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { scene } from './sky'

export const fish = new T.Group()
scene.add(fish)
fish.position.z = -1.32
let faces,
  head,
  mixer,
  current,
  last = 0
const actions = {}
export const ready = new GLTFLoader()
  .loadAsync('./whale/Dafeiyu.glb')
  .then(({ scene: model, animations }) => {
    const bounds = new T.Box3().setFromObject(model)
    const scale = 2.17 / (bounds.max.y - bounds.min.y)
    const pivot = new T.Group()
    pivot.scale.setScalar(scale)
    pivot.position.y = -bounds.min.y * scale
    fish.add(pivot)
    pivot.add(model)
    faces = ['WhaleFace', 'Smile', 'ClosedEyes', 'Blink', 'SmileBlink'].map(
      (n) => model.getObjectByName(n),
    )
    head = model.getObjectByName('Head')
    mixer = new T.AnimationMixer(model)
    for (const clip of animations) {
      clip.tracks = clip.tracks.filter(
        (track) =>
          !/^(WhaleFace|Smile|ClosedEyes|Blink|SmileBlink)\./.test(track.name),
      )
      actions[clip.name] = mixer.clipAction(clip)
    }
    document.body.dataset.avatar = 'ready'
  })
  .catch((e) => {
    document.body.dataset.avatar = 'failed'
    document.querySelector('#avatarState').textContent =
      '角色模型加载失败，请刷新重试'
    console.error(e)
  })
export function animateFish(t, hero) {
  if (!mixer) return
  const dt = Math.min(0.06, t - last)
  last = t
  const chatting = document.querySelector('dialog[open] #chat')
  const angle = chatting
    ? 0
    : Math.atan2(hero.position.x, hero.position.z + 1.32)
  fish.rotation.y +=
    Math.atan2(
      Math.sin(angle - fish.rotation.y),
      Math.cos(angle - fish.rotation.y),
    ) *
    (1 - Math.exp(-dt * 6))
  const next = chatting
    ? document.querySelector('#send').disabled
      ? 'paint'
      : performance.now() < Number(document.body.dataset.speaking)
        ? 'contact'
        : 'listen'
    : 'idle'
  if (current !== next) {
    if (current) actions[current].fadeOut(0.32)
    actions[next].reset().fadeIn(0.32).play()
    current = next
  }
  mixer.update(dt)
  // These are mutually exclusive face meshes. Interpolating scales collapses the face.
  const blink = t % 4.35 < 0.115 && t > 0.2,
    smile = next === 'contact'
  const chosen = blink ? (smile ? 4 : 3) : smile ? 1 : 0
  faces.forEach((f, i) => {
    f.visible = i === chosen
    f.scale.setScalar(1)
  })
  if (!chatting) head.rotation.x -= 0.21
}
