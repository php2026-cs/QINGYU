import * as T from 'three'

// Model-space capsules stay attached during rotation, independent of voxel density.
// Each pen-down gesture has one coverage value, even where adjacent segments overlap.
export function line(model, a, b, radius, power, hex, mirror, begin) {
  const strokes = (model.strokes ??= [])
  if (begin || !strokes.length)
    strokes.push({ rgb: new T.Color(hex).toArray(), radius, power, lines: [] })
  const stroke = strokes.at(-1)
  stroke.lines.push([...a.toArray(), ...b.toArray()])
  if (mirror) stroke.lines.push([-a.x, a.y, a.z, -b.x, b.y, b.z])
}
const cells = 16,
  bins = cells ** 3,
  width = 1024
const grid = (v) =>
  Math.max(0, Math.min(cells - 1, Math.floor(((v + 1) * cells) / 2)))
const at = (x, y, z) => x + cells * (y + cells * z)
function index(strokes) {
  const lists = new Array(bins)
  let size = bins
  for (const [i, stroke] of strokes.entries()) {
    const r = stroke.radius * 1.25 + 0.004
    for (const l of stroke.lines) {
      const lo = (j) => grid(Math.min(l[j], l[j + 3]) - r),
        hi = (j) => grid(Math.max(l[j], l[j + 3]) + r)
      for (let z = lo(2); z <= hi(2); z++)
        for (let y = lo(1); y <= hi(1); y++)
          for (let x = lo(0); x <= hi(0); x++) {
            const id = at(x, y, z)
            ;(lists[id] ??= []).push({ l, stroke, i })
            size += 3
          }
    }
  }
  return { lists, size }
}
export function paintLayer(material) {
  const pixels = new T.DataTexture(null, width, 0, T.RGBAFormat, T.FloatType)
  const map = { value: pixels }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.ink = map
    shader.vertexShader =
      'varying vec3 clayPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nclayPos = position;',
      )
    shader.fragmentShader =
      `
 varying vec3 clayPos;
 uniform highp sampler2D ink;
 vec4 readInk(int id){return texelFetch(ink,ivec2(id % ${width},id / ${width}),0);}
 vec3 applyInk(vec3 base){
   ivec3 p=ivec3(clamp(floor((clayPos+1.)*${cells / 2}.),0.,${cells - 1}.));
   vec2 range=readInk(p.x+${cells}*(p.y+${cells}*p.z)).xy;
   float prev=-1.,alpha=0.;
   vec3 tint=base;
   float aa=clamp(length(fwidth(clayPos))*.6,.0005,.005);
   for(int j=int(range.x);j<int(range.y);j+=3){
    vec4 a=readInk(j),b=readInk(j+1),c=readInk(j+2);
    if(prev!=b.w){
      base=mix(base,tint,alpha);prev=b.w;alpha=0.;tint=c.rgb;
    }
    vec3 v=b.xyz-a.xyz,q=clayPos-a.xyz;
    float d=length(q-v*clamp(dot(q,v)/max(1.e-10,dot(v,v)),0.,1.));
    float edge=aa+a.w*.055;
    alpha=max(alpha,(1.-smoothstep(a.w-edge,a.w+edge,d))*c.w);
   }
   return mix(base,tint,alpha);
 }
 ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb=applyInk(diffuseColor.rgb);',
      )
  }
  return {
    update(model) {
      const { lists, size } = index(model.strokes ?? [])
      const h = Math.ceil(size / width)
      if (pixels.image.height < h) {
        pixels.dispose()
        pixels.image = {
          width,
          height: h + 4,
          data: new Float32Array((h + 4) * width * 4),
        }
      }
      const data = pixels.image.data
      data.fill(0, 0, bins * 4)
      let next = bins
      lists.forEach((list, id) => {
        data[id * 4] = next
        for (const { l, stroke, i } of list) {
          const k = next * 4
          data.set(l.slice(0, 3), k)
          data[k + 3] = stroke.radius
          data.set(l.slice(3), k + 4)
          data[k + 7] = i
          data.set(stroke.rgb, k + 8)
          data[k + 11] = stroke.power
          next += 3
        }
        data[id * 4 + 1] = next
      })
      pixels.needsUpdate = true
    },
    dispose: () => pixels.dispose(),
  }
}

// Bake the same paths for standard vertex-colour viewers and small shelf previews.
export function bake(g, model, detail = false) {
  if (!model.strokes?.length) return g
  const { lists } = index(model.strokes)
  const { position, normal, color } = g.attributes
  function sample(x, y, z, base) {
    const list = lists[at(grid(x), grid(y), grid(z))]
    if (!list) return base
    let prev,
      alpha = 0
    const blend = () => {
      if (alpha > 0)
        base = base.map((v, i) => T.MathUtils.lerp(v, prev.rgb[i], alpha))
      alpha = 0
    }
    for (const { stroke, l } of list) {
      if (stroke !== prev) {
        blend()
        prev = stroke
      }
      const a = x - l[0],
        b = y - l[1],
        c = z - l[2],
        u = l[3] - l[0],
        v = l[4] - l[1],
        w = l[5] - l[2]
      const t = T.MathUtils.clamp(
        (a * u + b * v + c * w) / Math.max(1e-10, u * u + v * v + w * w),
        0,
        1,
      )
      const d = Math.hypot(a - u * t, b - v * t, c - w * t)
      const edge = stroke.radius * 0.055 + 0.002
      alpha = Math.max(
        alpha,
        stroke.power *
          (1 -
            T.MathUtils.smoothstep(
              d,
              stroke.radius - edge,
              stroke.radius + edge,
            )),
      )
    }
    blend()
    return base
  }
  if (!detail) {
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i)
      if (lists[at(grid(x), grid(y), grid(z))])
        color.setXYZ(
          i,
          ...sample(x, y, z, [color.getX(i), color.getY(i), color.getZ(i)]),
        )
    }
    return g
  }
  // Split touched faces for GLB only. The original, unsplit surface is used for STL.
  const points = [],
    normals = [],
    colors = []
  const mid = (a, b) => a.map((x, i) => (x + b[i]) * 0.5)
  const vertex = (i) => [
    position.getX(i),
    position.getY(i),
    position.getZ(i),
    normal.getX(i),
    normal.getY(i),
    normal.getZ(i),
    color.getX(i),
    color.getY(i),
    color.getZ(i),
  ]
  function triangle(a, b, c, depth) {
    if (depth) {
      const ab = mid(a, b),
        bc = mid(b, c),
        ca = mid(c, a)
      triangle(a, ab, ca, depth - 1)
      triangle(ab, b, bc, depth - 1)
      triangle(bc, c, ca, depth - 1)
      triangle(ab, bc, ca, depth - 1)
    } else
      for (const v of [a, b, c]) {
        points.push(...v.slice(0, 3))
        normals.push(...v.slice(3, 6))
        colors.push(...sample(v[0], v[1], v[2], v.slice(6)))
      }
  }
  const touched = (i) =>
    lists[
      at(grid(position.getX(i)), grid(position.getY(i)), grid(position.getZ(i)))
    ]
  let count = 0
  for (let i = 0; i < position.count; i += 3)
    if (touched(i) || touched(i + 1) || touched(i + 2)) count++
  const level = count < 18000 ? 2 : count < 70000 ? 1 : 0
  for (let i = 0; i < position.count; i += 3)
    triangle(
      vertex(i),
      vertex(i + 1),
      vertex(i + 2),
      touched(i) || touched(i + 1) || touched(i + 2) ? level : 0,
    )
  const result = new T.BufferGeometry()
  for (const [key, values] of Object.entries({
    position: points,
    normal: normals,
    color: colors,
  }))
    result.setAttribute(key, new T.Float32BufferAttribute(values, 3))
  result.normalizeNormals()
  return result
}
