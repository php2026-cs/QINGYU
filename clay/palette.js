import { Color, Vector3 } from 'three'

// Each finish is mapped to the same architectural role across all three gardens.
// Rows are zenith, horizon, water, mist, sunlight, skylight and bounce.
export const gardens = [
  {
    name: '青瓷',
    day: ['7aafc1', 'efe9d8', '5b9d9d', 'c2d3d4', 'fff2d9', 'ecf5ff', 'c6bcb1'],
    dusk: [
      '8296af',
      'f2ccaa',
      '769292',
      'c8bfbc',
      'ffd5ab',
      'e6e2f4',
      'b59385',
    ],
    night: [
      '0b2036',
      '526983',
      '20495a',
      '4a6172',
      'aec5ef',
      '98b3de',
      '474b60',
    ],
  },
  {
    name: '杏汀',
    day: ['a9bbc8', 'ffe2c4', '91acaa', 'ded0c3', 'ffe2c5', 'fff3ed', 'c3a6a0'],
    dusk: [
      '8a819f',
      'f6bc98',
      '948693',
      'd6ada5',
      'ffbc83',
      'e6d9f1',
      'b08e87',
    ],
    night: [
      '1e1b35',
      '796582',
      '4a475d',
      '60536b',
      'c3c5ed',
      'b3a2d9',
      '643e49',
    ],
  },
  {
    name: '松岚',
    day: ['7896aa', 'dce6dc', '4a8185', 'b3c9c7', 'ecf5eb', 'e6f1ff', '9daea6'],
    dusk: [
      '627f93',
      'eed8b9',
      '577f81',
      'a4bbb8',
      'ffe3ba',
      'dce5f1',
      'a5a19a',
    ],
    night: [
      '0b1f29',
      '43636e',
      '163437',
      '38565f',
      '96c3ce',
      '93c8da',
      '324d57',
    ],
  },
]
const key = 'clay-court-finish'
let selected = Math.max(
  0,
  gardens.findIndex((g) => g.name === localStorage.getItem(key)),
)
const targets = [
  new Vector3(1, 0, 0),
  new Vector3(0, 1, 0),
  new Vector3(0, 0, 1),
]
export const lamplight = { value: 0 }
export const weights = targets[selected].clone()
export const currentGarden = () => gardens[selected].name
export function nextGarden() {
  selected = (selected + 1) % gardens.length
  localStorage.setItem(key, currentGarden())
  return currentGarden()
}
const modes = gardens.map((g) =>
  [g.day, g.dusk, g.night].map((row) => row.map((hex) => new Color('#' + hex))),
)
export const colors = modes[selected][0].map((c) => c.clone())
const roles = new Map()
function role(keys, values) {
  const set = values.split(' ').map((hex) => new Color('#' + hex))
  for (const code of keys.split(' ')) roles.set(parseInt(code, 16), set)
}
role('e5decd eee9de fff6e1', 'e6e1d3 eadacb d7ddd6')
role('dbd4c4 d7cbb8 dac6b0 d4c4b0', 'dbd4c3 e4c5ae c0c6bd')
role('c29e84 ba9880', 'bca08b c88768 87958c')
role('d9c6b6', 'd8c4aa e0b4a6 aab7b1')
role('60747a 889ba0 747985', '67818b 89757e 657888')
role('607a79 54706b 587371', '477774 975548 36584f')
role('879385 839384', '819673 b18b60 607c67')
role('afa079 b49568', 'b4955f bd8952 999274')
role('42565b 454b50', '354e50 61443f 293f41')
role('6c8274 a6b0a5', '99ab96 c4a691 80998f')
role('8aab70', '88a876 da9994 5f9070')
role('698d67', '63865a c2796a 3f725a')
role('b7bf86', 'b0b879 efb89e 88a582')
role('405f51', '3f6455 805d50 254f49')
const bindings = []
export function paintFinish(material, hex) {
  const set = roles.get(hex)
  if (set) {
    const target = material.color
    target.copy(set[selected])
    bindings.push({ target, set })
  }
  return material
}
export function paintedVertices(g) {
  const c = g.getAttribute('color')
  const glow = new Float32Array(c.count)
  const cols = [0, 1, 2].map(() => new Float32Array(c.count * 3))
  const v = new Color()
  for (let j = 0; j < c.count; j++) {
    v.fromBufferAttribute(c, j)
    const code = v.getHex()
    // Blender assigns these vertex colors exclusively to glazing and lamps.
    glow[j] = code === 0x454b50 ? 0.65 : code === 0xebd5a2 ? 1 : 0
    const set = roles.get(code)
    for (let k = 0; k < 3; k++) (set?.[k] ?? v).toArray(cols[k], j * 3)
  }
  return { cols, glow }
}
export function transition(mode, f) {
  weights.lerp(targets[selected], f)
  lamplight.value += ([0, 0.26, 1][mode] - lamplight.value) * f
  colors.forEach((c, i) => c.lerp(modes[selected][mode][i], f))
  for (const { target, set } of bindings) target.lerp(set[selected], f)
}
