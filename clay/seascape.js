import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// The sky is a shell around the viewer. The solar orb, moving cloud banks
// and the reflecting sea all have their own world-space geometry.
export function seascape(scene, uniforms) {
  const sunDir = new T.Vector3(0.565, 0.115, -1).normalize()
  uniforms.sunDir = { value: sunDir }
  const dome = new T.Mesh(
    new T.SphereGeometry(187, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 direction;
 void main(){
  direction=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
      fragmentShader: `varying vec3 direction;
 uniform vec3 sky,haze,sunDir;
 uniform float night;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 void main(){
  vec3 ray=normalize(direction);
  float angle=length(ray-sunDir);
  float a=smoothstep(-.07,.58,ray.y);
  vec3 light=mix(vec3(1.,.714,.41),vec3(.51,.67,.94),night);
  vec3 c=mix(haze,sky,pow(a,.55));
  c+=light*(1.-.76*night)*(.18*exp(-3.*angle)+.32*exp(-16.*angle)+.27*exp(-35.*angle));
  vec3 q=ray*245.;
  float d=length(fract(q)-.5);
  c+=night*step(.98,hash(floor(q)))*(1.-smoothstep(.0,.195,d))*smoothstep(.0,.3,ray.y);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`,
    }),
  )
  dome.renderOrder = -100
  scene.add(dome)
  const sun = new T.Mesh(
    new T.SphereGeometry(6.8, 48, 28),
    new T.MeshBasicMaterial({ fog: false }),
  )
  scene.add(sun)
  const clouds = cloudBanks(scene, uniforms)
  const sea = ocean(uniforms)
  scene.add(sea)
  const noon = new T.Color(0xfffff5),
    moon = new T.Color(0xcfe2ed)
  return (camera, t) => {
    dome.position.copy(camera.position)
    sun.position.copy(camera.position).addScaledVector(sunDir, 157)
    sun.material.color.copy(noon).lerp(moon, uniforms.night.value)
    clouds.rotation.y = 0.0016 * t
    sea.position.set(camera.position.x, -3.85, camera.position.z)
  }
}

// A periodic 3D noise field. Density is integrated along each camera ray
// inside a cloud volume. No painted sprites or camera-facing quads.
function cloudBanks(scene, u) {
  const n = 48,
    data = new Uint8Array(n * n * n)
  let seed = 1975
  for (let i = 0; i < data.length; i++) {
    seed = (1664525 * seed + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const field = new T.Data3DTexture(data, n, n, n)
  field.wrapS = field.wrapT = field.wrapR = T.RepeatWrapping
  field.format = T.RedFormat
  field.magFilter = field.minFilter = T.LinearFilter
  field.needsUpdate = true
  const clouds = new T.Group()
  scene.add(clouds)
  const geo = new T.BoxGeometry(2, 2, 2)
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + 0.09,
      r = 85 + (i % 3) * 8
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      uniforms: { ...u, field: { value: field }, seed: { value: i * 0.127 } },
      vertexShader: `varying vec3 eye,edge;
  void main(){
    eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
    edge=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
      fragmentShader: `uniform highp sampler3D field;
  varying vec3 eye,edge;
  uniform vec3 haze,sky;
  uniform float seed,night,time;
  float density(vec3 p){
    vec3 q=p*vec3(.21,.049,.088)+vec3(seed+.00087*time,seed,.23);
    float n=.57*texture(field,q).r+.29*texture(field,q*2.19).r+.14*texture(field,q*5.6).r;
    p.y+=.15+.14*cos(5.*p.x+seed*14.);
    return smoothstep(.02,.34,n-.28-.33*dot(p,p))*smoothstep(1.,1.16,1.98-max(abs(p.x),abs(p.z)));
  }
  void main(){
    vec3 dir=normalize(edge-eye);
    vec3 enter=(-sign(dir)-eye)/dir;
    float front=max(max(enter.x,enter.y),enter.z);
    float stepSize=max(0.,length(edge-eye)-front)/16.;
    vec3 p=eye+dir*(front+stepSize*.5);
    float alpha=0.;
    vec3 col=vec3(0.);
    vec3 shadow=mix(sky,haze,.56)*.87;
    vec3 bright=mix(vec3(1.,.969,.893),haze,.1+.82*night);
    for(int j=0;j<16;j++){
      float d=density(p);
      float k=(1.-alpha)*(1.-exp(-d*stepSize*2.7));
      float sun=clamp(.53+.45*p.y+.55*(d-density(p+vec3(.038,.18,0.))),0.,1.);
      col+=k*mix(shadow,bright,sun);
      alpha+=k;
      p+=dir*stepSize;
    }
    gl_FragColor=vec4(col/max(alpha,.0001),alpha*.82);
    #include <colorspace_fragment>
  }`,
    })
    const bank = new T.Mesh(geo, material)
    bank.position.set(
      r * Math.sin(a),
      4.6 + Math.sin(i * 7.3) * 3.2,
      r * Math.cos(a),
    )
    bank.rotation.y = a
    bank.scale.set(23 + 4 * Math.sin(i), 3.4 + (i % 4) * 1.4, 9.5)
    clouds.add(bank)
  }
  return clouds
}

function ocean(u) {
  // Concentrate the tessellation near the camera for real wave silhouettes.
  const g = new T.RingGeometry(0.01, 185, 144, 96)
  const v = g.attributes.position
  for (let j = 0; j < v.count; j++) {
    const r = Math.hypot(v.getX(j), v.getY(j))
    const k = 0.19 + (0.81 * r) / 185
    v.setXY(j, v.getX(j) * k, v.getY(j) * k)
  }
  const size = matchMedia('(pointer:coarse)').matches ? 384 : 640
  const water = new Reflector(g, {
    textureWidth: size,
    textureHeight: size,
    multisample: 0,
    clipBias: 0.001,
    shader: {
      uniforms: {
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        color: { value: null },
      },
      vertexShader: `varying vec3 pos;
 varying vec4 uvMirror;
 uniform mat4 textureMatrix;
 uniform float time;
 void main(){
   vec3 p=position;
   pos=(modelMatrix*vec4(p,1.)).xyz;
   uvMirror=textureMatrix*vec4(p,1.);
   float h=.052*sin(pos.x*.66+pos.z*.51+time*.73)+.034*sin(pos.z*1.4-pos.x*.5-time*.66);
   p.z+=h;
   pos.y+=h;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `varying vec3 pos;
 varying vec4 uvMirror;
 uniform sampler2D tDiffuse;
 uniform vec3 sea,haze,sunDir;
 uniform float time,night;
 vec2 ripple(vec2 p,float t){
   return vec2(sin(p.x*.73+p.y*.9+t)+.42*sin(p.x*2.51-p.y*3.31+t),
     sin(p.y*2.23-.4*p.x-t*.68)+.58*sin(p.y*4.64+p.x*1.48+t*.8));
 }
 void main(){
   vec3 V=cameraPosition-pos;
   float d=length(V);
   V=normalize(V);
   vec2 p=pos.xz;
   vec2 n=ripple(p,time*.74)+.46*ripple(p*2.5,-time)+.18*ripple(p*7.,time*1.4);
   vec3 N=normalize(vec3(n.x*.044,1.,n.y*.072));
   float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
   vec2 q=uvMirror.xy/uvMirror.w+n*.0054;
   vec3 mirror=texture2D(tDiffuse,clamp(q,.002,.998)).rgb;
   vec3 col=mix(sea*.72,mirror,.33+.46*fresnel);
   vec3 R=reflect(-V,N);
   float s=clamp(dot(R,sunDir),0.,1.);
   col+=mix(vec3(1.,.87,.64),vec3(.43,.62,.89),night)*(.29*pow(s,64.)+1.4*pow(s,540.));
   col=mix(col,haze,smoothstep(27.,114.,d));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`,
    },
  })
  // Use a broadly supported 8-bit reflection buffer for mobile WebGL 2.
  water.getRenderTarget().texture.type = T.UnsignedByteType
  Object.assign(water.material.uniforms, u)
  water.rotation.x = -Math.PI / 2
  water.renderOrder = 4
  return water
}
