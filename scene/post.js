import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'
import { scene, cam, renderer } from './world'
export const composer = new EffectComposer(renderer)
const bloom = new UnrealBloomPass(new T.Vector2(512, 320), 0.21, 0.47, 1.03)
const fxaa = new ShaderPass(FXAAShader)
const finish = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, px: { value: new T.Vector2() } },
  vertexShader:
    'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 px;
 void main(){
 float edge=smoothstep(.26,.51,abs(v.x-.5))*(1.-smoothstep(.0,.32,v.y));
 vec2 d=px*1.55*edge;
 vec3 c=texture2D(tDiffuse,v).rgb*.4;
 c+=.15*(texture2D(tDiffuse,v+d).rgb+texture2D(tDiffuse,v-d).rgb+texture2D(tDiffuse,v+vec2(d.x,-d.y)).rgb+texture2D(tDiffuse,v+vec2(-d.x,d.y)).rgb);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 gl_FragColor=vec4(c*(1.-.13*dot(v-.5,v-.5))+.017*(grain-.5),1.);
 }`,
})
for (const pass of [
  new RenderPass(scene, cam),
  bloom,
  new OutputPass(),
  fxaa,
  finish,
])
  composer.addPass(pass)
export function size() {
  const w = innerWidth,
    h = innerHeight,
    dpr = Math.min(2, devicePixelRatio, Math.sqrt(2600000 / (w * h)))
  cam.aspect = w / h
  cam.updateProjectionMatrix()
  renderer.setPixelRatio(dpr)
  renderer.setSize(w, h)
  composer.setPixelRatio(dpr)
  composer.setSize(w, h)
  bloom.setSize(w * dpr * 0.5, h * dpr * 0.5)
  for (const v of [fxaa.uniforms.resolution, finish.uniforms.px])
    v.value.set(1 / (w * dpr), 1 / (h * dpr))
}
