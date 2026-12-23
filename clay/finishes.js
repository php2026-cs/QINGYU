import * as T from 'three'
import { paintFinish, paintedVertices, weights, lamplight } from './palette'

export function tintCourts(g) {
  const { cols, glow } = paintedVertices(g)
  g.setAttribute('lantern', new T.BufferAttribute(glow, 1))
  for (const [i, name] of ['color', 'apricot', 'pine'].entries())
    g.setAttribute(name, new T.BufferAttribute(cols[i], 3))
}

// Sample the solid in world coordinates so seams and mineral veins continue
// across module boundaries. Fine joints soften with distance.
export function finish(
  color,
  { paving = false, kit = false, leaf = false } = {},
) {
  const metal = color === 0xafa079
  const m = new T.MeshStandardMaterial({
    color,
    roughness: metal ? 0.39 : leaf ? 0.77 : 0.88,
    metalness: metal ? 0.38 : 0,
    vertexColors: kit,
  })
  paintFinish(m, color)
  m.customProgramCacheKey = () => [kit, paving, leaf].join(':')
  m.onBeforeCompile = (shader) => {
    shader.uniforms.lamplight = lamplight
    shader.uniforms.finishMix = { value: weights }
    shader.uniforms.breezeTime = wind
    shader.vertexShader =
      `varying vec3 quarry;uniform float breezeTime;
   ${kit ? 'attribute vec3 apricot,pine;attribute float lantern;varying float glass;uniform vec3 finishMix;' : ''}\n` +
      shader.vertexShader
        .replace(
          '#include <color_vertex>',
          kit
            ? 'glass=lantern;vColor=color*finishMix.x+apricot*finishMix.y+pine*finishMix.z;'
            : '#include <color_vertex>',
        )
        .replace(
          '#include <project_vertex>',
          `
      vec4 place=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        place=instanceMatrix*place;
      #endif
      quarry=(modelMatrix*place).xyz;
      ${leaf ? 'transformed.x+=.048*sin(breezeTime*1.27+quarry.x+quarry.z)*smoothstep(.2,2.8,quarry.y);' : ''}
      #include <project_vertex>
    `,
        )
    if (kit)
      shader.fragmentShader =
        'varying float glass;uniform float lamplight;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=glass*lamplight*vec3(1.,.565,.207);
  `,
        )
    shader.fragmentShader =
      `varying vec3 quarry;
  float mineral(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);
  }
  float bed(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec2 v=vec2(0.,1.);
    return mix(mix(mix(mineral(i),mineral(i+v.yxx),f.x),mix(mineral(i+v.xyx),mineral(i+v.yyx),f.x),f.y),
      mix(mix(mineral(i+v.xxy),mineral(i+v.yxy),f.x),mix(mineral(i+v.xyy),mineral(i+v.yyy),f.x),f.y),f.z);
  }\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    float closeUp=1.-smoothstep(12.,35.,length(vViewPosition));
    float mineralVeins=bed(quarry*vec3(.96,3.6,1.12));
    float grit=mineral(floor(quarry*73.));
    diffuseColor.rgb*=1.+closeUp*(.103*(mineralVeins-.5)+.065*(grit-.5));
    diffuseColor.rgb*=.84+.16*smoothstep(-.1,.54,quarry.y);
    ${
      paving
        ? `
    vec2 tile=quarry.xz/vec2(1.82,1.27)+.5;
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 r=abs(fract(tile)-.5);
    vec2 aa=max(fwidth(quarry.xz)/vec2(1.82,1.27),vec2(.001));
    vec2 seam=smoothstep(.494-aa,.5+aa,r);
    float joint=max(seam.x,seam.y);
    diffuseColor.rgb*=1.14+closeUp*(.061*(mineral(vec3(floor(tile),0.))-.5)-joint*.235);
    `
        : ''
    }
  `,
      )
  }
  return m
}
export const wind = { value: 0 }
