// Wind sea with analytic Gerstner slopes and a local damped wave equation.
// Distances are metres. The waterline is at world y=0.
window.buildTide=function(scene,clock,night,ripple,dusk){
 const T=window.THREE,compact=matchMedia('(max-width:700px),(pointer:coarse)').matches;
 const N=176,L=32,dx=L/N,fixed=1/40,ratio=(3.3*fixed/dx)**2;
 let cur=new Float32Array(N*N),prev=cur.slice(),since=0,last=0,stamp=-99,age=0;
 const height=new T.DataTexture(cur,N,N,T.RedFormat,T.FloatType);
 height.minFilter=height.magFilter=T.NearestFilter;height.needsUpdate=true;
 function wave(t){
  if(stamp!==ripple.value.z&&ripple.value.z>=0){
   stamp=ripple.value.z;
   const x=Math.round((ripple.value.x+16)/dx),z=Math.round((ripple.value.y+30)/dx);
   for(let j=Math.max(2,z-4);j<=Math.min(N-3,z+4);j++)for(let i=Math.max(2,x-4);i<=Math.min(N-3,x+4);i++){
    const q=((i-x)**2+(j-z)**2)/4;
    cur[j*N+i]+= .054*(1-q)*Math.exp(-q)
   }
   age=6;
  }
  since+=Math.min(.12,Math.max(0,t-last));last=t;
  if(age<=0){since=0;return}
  while(since>=fixed){
   for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
    const p=j*N+i;
    const d=cur[p+N]+cur[p-N]+cur[p-1]+cur[p+1]-4*cur[p];
    const drag=(i<5||j<5||i>N-6||j>N-6)?.77:.985;
    prev[p]=cur[p]+(cur[p]-prev[p])*drag+ratio*d;
   }
   [cur,prev]=[prev,cur];since-=fixed;age-=fixed
  }
  height.image.data=cur;height.needsUpdate=true
 }
 const nx=compact?238:420,nz=compact?244:396;
 const mesh=new T.PlaneGeometry(2,2,nx,nz);mesh.rotateX(-Math.PI/2);
 const pos=mesh.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i);
  pos.setXYZ(i,18*x+202*Math.pow(x,7),0,-10+24*z+196*Math.pow(z,7))
 }
 mesh.computeBoundingSphere();
 const mirror=new T.PerspectiveCamera(),projection=new T.Matrix4();
 const reflection=new T.WebGLRenderTarget(640,360,{depthBuffer:true});
 const vs=`
 uniform float clock;uniform sampler2D field;
 varying vec3 vP,vN;varying float bend;
 void swell(in vec2 axis,float wavelength,float amplitude,float steep,vec2 xz,inout vec3 p,inout vec3 tx,inout vec3 tz){
   float k=6.2831853/wavelength;
   vec2 d=normalize(axis);float a=k*dot(xz,d)-sqrt(9.81*k)*clock*.73;
   float c=cos(a),s=sin(a);
   p+=amplitude*vec3(steep*d.x*c,s,steep*d.y*c);
   vec3 diff=k*amplitude*vec3(-steep*d.x*s,c,-steep*d.y*s);
   tx+=diff*d.x;tz+=diff*d.y;
 }
 void main(){
   vec3 p=position,tx=vec3(1.,0.,0.),tz=vec3(0.,0.,1.);vec2 q=p.xz;
   swell(vec2(.21,1.),6.3,.072,.65,q,p,tx,tz);
   swell(vec2(-.63,1.),3.1,.037,.51,q,p,tx,tz);
   swell(vec2(.45,1.),1.73,.022,.54,q,p,tx,tz);
   swell(vec2(.14,-1.),.93,.009,.55,q,p,tx,tz);
   swell(vec2(-.92,.42),.71,.005,.34,q,p,tx,tz);
   vec2 uv=(q+vec2(16.,30.))/32.;vec2 h=vec2(1./176.,0.);
   float v=texture2D(field,uv).x;
   p.y+=v;tx.y+=2.75*(texture2D(field,uv+h).x-texture2D(field,uv-h).x);
   tz.y+=2.75*(texture2D(field,uv+h.yx).x-texture2D(field,uv-h.yx).x);
   vP=p;vN=normalize(cross(tz,tx));bend=v;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
 const fs=`
 uniform float clock,night,dusk;uniform vec3 ripple;uniform mat4 mirrorVP;uniform sampler2D reflected;
 varying vec3 vP,vN;varying float bend;
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
  vec3 eye=normalize(cameraPosition-vP);
  float dist=distance(cameraPosition,vP);
  vec2 p=vP.xz,u=p*vec2(1.53,4.1)+clock*vec2(.32,-.56);
  float r=noise(u)+.54*noise(u*2.31+vec2(17.,clock*1.3))+.23*noise(u*5.18);
  vec3 n=normalize(mix(vN,vec3(0,1,0),.4*smoothstep(18.,88.,dist))+
   vec3(.092*(r-.85),0.,.112*(noise(u.yx*2.16)-.5)));
  float age=clock-ripple.z;float radius=length(p-ripple.xy);
  if(age<3.5&&radius>.001)n.xz+=normalize(p-ripple.xy)*.135*sin(radius*13.-age*39.)*exp(-abs(radius-3.*age)*1.2-age*.65);
  n=normalize(n);
  float cosine=clamp(dot(n,eye),.025,1.);
  float fresnel=.0204+.9796*pow(1.-cosine,5.);
  vec3 reflectedRay=reflect(-eye,n);
  vec4 proj=mirrorVP*vec4(vP,1.);
  vec2 uv=proj.xy/proj.w*.5+.5;
  uv+=vec2(-n.x*.155,n.z*.34+n.x*.044)*(.74+.39*r);
  vec3 refl=texture2D(reflected,clamp(uv,.004,.996)).rgb;
  refl=mix(refl,sqrt(max(refl,vec3(0.))),.26);
  float ground=1.35+smoothstep(5.,29.,length(p))*5.+noise(p*.19)*1.3;
  float optical=ground/max(.1,abs(refract(-eye,n,.751).y));
  vec3 trans=exp(-vec3(.73,.257,.156)*optical);
  vec3 water=mix(vec3(.067,.46,.55),vec3(.135,.846,.75),clamp(.12+trans.g*1.66+.095*(r-.8),.0,1.));
  water+=vec3(.052,.052,.028)*noise(p*.54+n.xz*.5);
  water=mix(water,mix(vec3(.224,.284,.461),vec3(.477,.425,.56),trans.g),dusk);
  water=mix(water,vec3(.022,.121,.239)+trans.g*vec3(.028,.209,.268),night);
  float dock=(1.-smoothstep(1.38,2.47,abs(p.x)))*smoothstep(-16.,-14.7,p.y);
  water*=1.-.48*dock;
  vec3 color=mix(water,refl,clamp(.12+.66*fresnel,.12,.82));
  vec3 sun=normalize(vec3(.012,.164-.108*dusk+.073*night,-1.));
  float glint=max(0.,dot(sun,reflectedRay));
  float streak=exp(-abs(eye.x+.012)*14.)*max(0.,eye.z);
  color+=mix(mix(vec3(1.,.9,.68),vec3(1.,.58,.204),dusk),vec3(.59,.824,1.),night)*(pow(glint,640.)*.83+pow(glint,75.)*.158+streak*.08)*(1.-.21*night+.48*dusk);
  float lamps=exp(-abs(abs(p.x)-1.9+n.x*1.64)*2.3)*smoothstep(-18.,-14.,p.y);
  color+=lamps*vec3(1.,.46,.09)*(.18+.49*r)*(night+.57*dusk);
  float shore=p.y-(-5.253-.973*sin(p.x*.319)-.69*cos(p.x*.67)-1.7);
  float foam=1.-smoothstep(.0,.68,abs(shore+.15*sin(clock*1.35+p.x)+.36*(r-.78)));
  color=mix(color,vec3(.935,.99,.95),.6*foam*smoothstep(.51,1.17,r));
  color=mix(color,mix(mix(vec3(.83,.907,.937),vec3(.988,.57,.37),dusk),vec3(.16,.238,.411),night),smoothstep(46.,205.,dist)*.94);
  gl_FragColor=vec4(color,1.);
 }`;

 const mat=new T.ShaderMaterial({uniforms:{clock,night,ripple,dusk,field:{value:height},reflected:{value:reflection.texture},mirrorVP:{value:projection}},vertexShader:vs,fragmentShader:fs,side:T.DoubleSide});
 const sea=new T.Mesh(mesh,mat);sea.name='潮汐 · 交叉涌浪';scene.add(sea);
 const size=new T.Vector2(),up=new T.Vector3(),dir=new T.Vector3(),refPos=new T.Vector3(),refQuat=new T.Quaternion();
 let ready=false,updated=-1,lastZoom=-1,lastAspect=-1;
 function draw(renderer,camera,t){
  wave(t);
  const now=performance.now();
  camera.getWorldDirection(dir);
  const need=dir.z<.86&&dir.y<.76;
  const changed=refPos.distanceToSquared(camera.position)>.04||Math.abs(camera.quaternion.dot(refQuat))<.9995||lastZoom!==camera.zoom||lastAspect!==camera.aspect;
  if(need&&(!ready||changed||now-updated>(compact?190:108))){
   renderer.getDrawingBufferSize(size);
   const factor=Math.min(.57,(compact?560:900)/Math.max(size.x,size.y));
   reflection.setSize(Math.ceil(size.x*factor),Math.ceil(size.y*factor));
   mirror.position.copy(camera.position);mirror.position.y*=-1;
   dir.y*=-1;up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;
   mirror.up.copy(up);mirror.lookAt(dir.add(mirror.position));
   mirror.projectionMatrix.copy(camera.projectionMatrix);mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);mirror.updateMatrixWorld();
   projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
   sea.visible=false;
   const prev=renderer.getRenderTarget();
   try{renderer.setRenderTarget(reflection);renderer.render(scene,mirror)}
   finally{renderer.setRenderTarget(prev);sea.visible=true}
   ready=true;updated=now;lastZoom=camera.zoom;lastAspect=camera.aspect;
   refPos.copy(camera.position);refQuat.copy(camera.quaternion)
  }
  renderer.render(scene,camera)
 }
 scene.userData.tide={draw,sea,invalidate(){ready=false}}
}
