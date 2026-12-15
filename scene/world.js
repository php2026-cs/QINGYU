import * as T from 'three'
import { times } from '../config/palette'
export const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(37, 1, 0.2, 205),
  renderer = new T.WebGLRenderer({ antialias: true })
document.body.append(renderer.domElement)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const light = new T.DirectionalLight(0xffffff, 1.85),
  fill = new T.HemisphereLight(0xffffff, 0xffffff, 2)
light.position.set(-9, 16, 7)
light.castShadow = true
light.shadow.mapSize.set(1536, 1536)
Object.assign(light.shadow.camera, {
  left: -17,
  right: 17,
  top: 17,
  bottom: -17,
  far: 55,
})
light.shadow.normalBias = 0.035
light.shadow.intensity = 0.46
scene.add(light, fill)
scene.fog = new T.Fog(0, 39, 78)
const modes = times.map((set) => set.map((c) => new T.Color(c)))
const colors = modes[0].map((c) => c.clone())
export const uniforms = {
  sky: { value: colors[0] },
  haze: { value: colors[1] },
  sea: { value: colors[2] },
  ratio: { value: 1 },
  night: { value: 0 },
  time: { value: 0 },
}
const sky = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 v;uniform vec3 sky,haze,sea;uniform float ratio,night,time;
float hash(vec2 p){return fract(sin(dot(p,vec2(13.51,45.21)))*43758.54);}
void main(){
 vec2 p=(v-vec2(.5+min(.254,.37/ratio),.74))*vec2(ratio,1.);
 float d=length(p);
 vec3 c=mix(haze,sky,smoothstep(.51,1.08,v.y));
 c=mix(sea,c,smoothstep(-.17,.56,v.y));
 vec3 sun=mix(vec3(1.,.88,.56),vec3(.8,.94,1.),night);
 c+=sun*(.34-.26*night)*exp(-d*6.);
 c=mix(c,sun*1.35,.82*(1.-smoothstep(.075,.076,d)));
 c+=.24*(1.-smoothstep(.0001,.001,abs(d-.09)));
 c+=.13*(1.-smoothstep(.0001,.001,abs(d-.119)));
 vec2 q=p*39.;float h=hash(floor(q));
 c+=night*step(.82,h)*(1.-smoothstep(.0,.06,length(fract(q)-.5)))*(.7+.3*sin(time+h*73.));
 vec2 ray=p+vec2(.45,.9)*fract(time*.08)*1.7-vec2(.18,.32);
 c+=night*exp(-abs(ray.x-.5*ray.y)*800.-abs(ray.y)*26.);
 c+=.045*max(0.,sin(35.*(p.x-p.y*.44)))*(1.-smoothstep(.0,.5,d))*step(p.y,0.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`,
  }),
)
sky.frustumCulled = false
sky.renderOrder = -100
scene.add(sky)
let mode = 0
export function cycle() {
  mode = (mode + 1) % 3
  return mode
}
export function atmosphere(t, dt) {
  const f = 1 - Math.exp(-dt * 1.35)
  colors.forEach((c, i) => c.lerp(modes[mode][i], f))
  scene.fog.color.copy(colors[3]).lerp(colors[1], 0.14)
  light.color.copy(colors[4])
  fill.color.copy(colors[5])
  fill.groundColor.copy(colors[6])
  uniforms.ratio.value = cam.aspect
  uniforms.time.value = t
  return (uniforms.night.value = T.MathUtils.lerp(
    uniforms.night.value,
    Number(mode === 2),
    f,
  ))
}
