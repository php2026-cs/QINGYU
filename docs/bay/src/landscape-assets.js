import { GLTFLoader } from './vendor/three/loaders/GLTFLoader.js';
import { KTX2Loader } from './vendor/three/loaders/KTX2Loader.js';
import { MeshoptDecoder } from './vendor/three/libs/meshopt_decoder.module.js';
import { installPlayfulAsset, installKoi } from './playful-assets.js?v=light4';

const T = window.THREE;
const V = (x,y,z) => new T.Vector3(x,y,z);

// The keeper's cottage shares meshes with the tower. Keep the circular masonry,
// ledges and window casings in asset space, before fitting to the headland.
function detachCottage(model, lens) {
  for (const name of ['door_cottage','body_rock','body_slate']) {
    const part = model.getObjectByName(name);
    if (part) part.visible = false;
  }
  model.traverseVisible(part => {
    if (!part.isMesh || !part.name.startsWith('body_')) return;
    const g = part.geometry, p = g.attributes.position, indices = g.index.array;
    const keep = new Uint8Array(p.count), vertex = V(), faces = [];
    for (let i=0; i<p.count; ++i) {
      vertex.fromBufferAttribute(p,i).applyMatrix4(part.matrixWorld);
      keep[i] = vertex.y > 9 || Math.hypot(vertex.x-lens.x,vertex.z-lens.z)<3.85;
    }
    for (let i=0; i<indices.length; i+=3) {
      const a=indices[i], b=indices[i+1], c=indices[i+2];
      if (keep[a] && keep[b] && keep[c]) faces.push(a,b,c);
    }
    if (faces.length !== indices.length) g.setIndex(faces);
  });
}

function paintTower(model,slot) {
  const lens = model.getObjectByName('lens_lens');
  const bounds = new T.Box3().setFromObject(model);
  const center = new T.Box3().setFromObject(lens).getCenter(V());
  detachCottage(model,center);
  const k=(slot.lensY-slot.ground)/(center.y-bounds.min.y);
  const root=new T.Group();
  root.position.set(slot.x,slot.ground,slot.z);
  root.scale.setScalar(k);
  model.position.set(-center.x,-bounds.min.y,-center.z);
  root.add(model);
  // Preserve the grain of the plaster, with painted stripes and gilded edges.
  const paint={
    body_render:`
      float d=min(abs(y-8.27),abs(y-16.61));
      vec3 cream=vec3(1.19,.88,.57);
      vec3 red=mix(vec3(.62,.046,.036),vec3(1.12,.058,.033),smoothstep(-1.68,1.68,y-(y<12.?8.2:16.55)));
      vec3 pigment=mix(cream,red,1.-smoothstep(1.55,1.59,d));
      pigment=mix(pigment,vec3(1.18,.49,.105),1.-smoothstep(.042,.064,abs(d-1.72)));
      pigment*=1.-.31*smoothstep(20.3,21.85,y);
      if(y>22.)pigment=vec3(.74,.088,.04);
    `,
    body_iron:`vec3 pigment=y>26.5?vec3(.79,.094,.047):vec3(.127,.067,.079);
      if(y>27.95||abs(y-26.53)<.07||abs(y-23.94)<.06) pigment=vec3(1.05,.43,.076);`,
    body_granite:`vec3 pigment=y>20.?vec3(.41,.134,.081):vec3(.49,.205,.114);
      if(y>22.52) pigment=vec3(.92,.39,.101);`,
    body_trim:`vec3 pigment=vec3(.23,.082,.051);`,
    lens_brass:`vec3 pigment=vec3(.96,.43,.085);`
  };
  for (const [name,code] of Object.entries(paint)) {
    const part=model.getObjectByName(name);
    const m=part.material;
    m.metalness=0; m.roughness=.75;
    m.normalScale?.setScalar(.32);
    m.customProgramCacheKey=()=>name;
    m.onBeforeCompile=s=>{
      s.vertexShader='varying float towerHeight;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        towerHeight=position.y*${part.scale.y.toFixed(7)}+${part.position.y.toFixed(7)};`);
      s.fragmentShader='varying float towerHeight;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float y=towerHeight;
        ${code}
        diffuseColor.rgb=pigment*(.81+.34*diffuseColor.rgb);
      `);
    };
  }
  // Warm translucent panes avoid a full extra render pass for transmission.
  const glass=model.getObjectByName('body_glass');
  glass.material=new T.MeshBasicMaterial({color:0xffce71,transparent:true,opacity:.31,depthWrite:false});
  const windows=model.getObjectByName('body_dark');
  windows.material=new T.MeshBasicMaterial({color:0xffb54f,side:T.DoubleSide});
  lens.material=new T.MeshStandardMaterial({color:0xffec93,emissive:0xffad28,roughness:.24});
  const lamp=model.getObjectByName('body_lamp');
  const fresnel=model.getObjectByName('lens');
  const flag=new T.PlaneGeometry(1,1,24,3);
  const cloth=new T.Mesh(flag,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));
  const uv=flag.attributes.uv, positions=flag.attributes.position;
  const colors=[];
  for(let i=0;i<uv.count;i++) colors.push(...new T.Color(uv.getX(i)<.1?0xffd485:0xf34a2c).toArray());
  flag.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  cloth.position.set(0,29.61-bounds.min.y,0);
  cloth.rotation.y=-.49;
  flag.boundingSphere=new T.Sphere(V(1.28,0,0),1.88);
  root.add(cloth);
  slot.illuminate=(light,angle)=>{
    fresnel.rotation.y=angle;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      const wave=Math.sin(u*6.8-angle*7.8);
      positions.setXYZ(i,2.72*u,(v-.5)*(1-.73*u)-.49+u*(.17*wave-.12),u*(.34*wave+.05));
    }
    positions.needsUpdate=true;
    flag.computeVertexNormals();
    lamp.material.emissiveIntensity=2+light*5;
    lens.material.emissiveIntensity=.46+light*2.3;
    windows.material.color.setRGB(1,.32+.31*light,.068+.17*light);
    glass.material.opacity=.18+.13*light;
  };
  return root;
}

// All meshes in the tree sample one world-space breeze. The artist's _WIND
// weights separate a rooted trunk, flexible twigs, and the flutter at the tips.
function bendBranches(node, time, gust, lightGarden) {
  const flowers=node.material.name.startsWith('cherry_blossom');
  const src=node.material;
  const m=node.material=new T.MeshLambertMaterial({
    map:src.map, side:src.side, vertexColors:src.vertexColors, alphaTest:src.alphaTest,
    color:flowers?0xfff8fd:0xffd7b6, emissive:flowers?0x210a11:0x271819
  });
  if (flowers) {
    m.map.anisotropy=4;
    m.alphaToCoverage=true;m.alphaTest=Math.max(m.alphaTest,.46);
  }
  m.customProgramCacheKey=()=>flowers?'sakura-pink':'sakura-wood';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{breezeClock:time,breezeGust:gust});
    s.vertexShader=`attribute vec4 _wind;
      uniform float breezeClock,breezeGust;
      varying float crown;
    `+s.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      #ifdef USE_INSTANCING
        vec3 at=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      #else
        vec3 at=(modelMatrix*vec4(position,1.)).xyz;
      #endif
      float t=breezeClock;
      float w=_wind.x;
      float a=t*1.48+at.x*.53-at.z*.34;
      float sway=sin(a)+.37*sin(2.57*t+at.z*.75)+.32;
      float tip=sin(t*4.37+_wind.y*6.28+at.x*.97)*_wind.z;
      float gust=breezeGust*(1.+.36*sin(t*2.56+at.z));
      vec3 delta=vec3(.128*sway+.049*tip+.265*gust,
                      .031*cos(a+1.3)+.052*tip-.047*gust,.064*cos(a*.82)+.032*tip);
      // Convert the global offset back into each quantized, rotated mesh.
      vec3 localOffset=(delta*mat3(modelMatrix))*w/dot(modelMatrix[0].xyz,modelMatrix[0].xyz);
      #ifdef USE_INSTANCING
        localOffset=(localOffset*mat3(instanceMatrix))/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
      #endif
      transformed+=localOffset;
      crown=clamp(.12*at.y-.28+.19*_wind.z+.12*sin(at.x*2.7+at.z*.96)+.11*_wind.y,0.,1.);
    `);
    if (flowers) {
      s.fragmentShader='varying float crown;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 pink=mix(vec3(.714,.088,.19),vec3(1.31,.755,.742),crown);
        float petal=dot(diffuseColor.rgb,vec3(.38,.46,.16));
        diffuseColor.rgb=pink*(.12+petal*1.41);
        totalEmissiveRadiance+=pink*.027;
        // Dissolve edge-on flower cards instead of showing sharp streaks.
        vec3 surfaceNormal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        float facing=abs(dot(surfaceNormal,normalize(vViewPosition)));
        diffuseColor.a*=smoothstep(.045,.29,facing);
      `);
    }
  };
  lightGarden(m,{thin:flowers||node.isInstancedMesh===true,cast:!node.isInstancedMesh});
}

// Attach the five-petal cups to the actual twigs and copy their wind weights.
function cherryFlowers(sprig,index,mobile) {
  const xyz=[],rgb=[],triangles=[];
  const vertex=(x,y,z,c)=>{
    xyz.push(x,y,z);
    rgb.push(...new T.Color(c).toArray());
    return xyz.length/3-1;
  };
  const heart=vertex(0,0,.22,0xffc133);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4, c=Math.cos(a), s=Math.sin(a);
    const base=vertex(.18*c,.18*s,.06,0xed7880);
    for(const [x,y,z] of [[.31,-.21,.11],[.59,-.37,.14],[.79,-.34,.25],[.94,-.17,.31],
        [.84,0,.26],[.94,.17,.31],[.79,.34,.25],[.59,.37,.14],[.31,.21,.11]]){
      vertex(x*c-y*s,y*c+x*s,z,x>.63?0xfffcef:0xffcbd2);
    }
    for(let j=1;j<9;++j) triangles.push(base,base+j,base+j+1);
    triangles.push(heart,base,i===4?1:base+10);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  const p=sprig.geometry.attributes.position, w=sprig.geometry.attributes._wind;
  const faces=sprig.geometry.index.array;
  const count=mobile?390:index<4?1180:680;
  const flowers=new T.InstancedMesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),count);
  const stem=new T.Object3D(), point=V(), wind=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const value=new T.Vector4(), weight=new T.Vector4();
  for(let i=0;i<count;i++){
    const k=3*Math.floor(((i*.618034+index*.137)%1)*faces.length/3);
    stem.position.set(0,0,0); value.set(0,0,0,0);
    for(let j=0;j<3;++j){
      const id=faces[k+j];
      stem.position.add(point.fromBufferAttribute(p,id));
      value.add(weight.fromBufferAttribute(w,id));
    }
    stem.position.multiplyScalar(1/3).applyMatrix4(sprig.matrixWorld);
    wind.setXYZW(i,value.x/3,value.y/3,value.z/3,1);
    stem.rotation.set(Math.sin(i*2.46)*1.36,i*1.72,index+i*2.4);
    stem.scale.setScalar(.066+.024*Math.sin(i*1.793));
    stem.updateMatrix();
    flowers.setMatrixAt(i,stem.matrix);
    flowers.setColorAt(i,new T.Color([0xffc5ca,0xffefe8,0xffabab,0xfffaf2][i%4]));
  }
  geo.setAttribute('_wind',wind);
  return flowers;
}

// Rosettes curve in local space around a twig. Wind is shared with the branch.
function canopy(sprig,index,mobile,scale){
 const verts=[],colors=[],faces=[];
 const N=mobile?12:16;
 function add(p,c){verts.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b)}
 for(let j=0;j<N;j++){
  const a=j*2.399963, y=1-2*(j+.5)/N, span=Math.sqrt(1-y*y);
  const normal=V(span*Math.cos(a),y,span*Math.sin(a));
  const u=normal.clone().cross(V(0,1,0)).normalize(),v=normal.clone().cross(u);
  const p=normal.clone().multiplyScalar(.35+.18*Math.cos(a*4)+.11*Math.sin(j*7.32));
  const c=new T.Color(0xf86c8c).lerp(new T.Color(0xfff4ee),.42+.34*y+.21*Math.cos(j*4));
  const start=verts.length/3;
  add(p,c.clone().multiplyScalar(.57));
  for(let k=0;k<10;k++){
   const b=k*Math.PI/5,r=k%2?.288:.415;
   const edge=p.clone().addScaledVector(normal,k%2?.087:.194).addScaledVector(u,r*Math.sin(b)).addScaledVector(v,r*Math.cos(b));
   add(edge,c.clone().lerp(new T.Color(0xffe8db),k%2?.19:.54));
   faces.push(start,start+1+(k+1)%10,start+1+k)
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setIndex(faces);geo.computeVertexNormals();
 const n=mobile?795:1510,stem=new T.Object3D(),wind=new T.InstancedBufferAttribute(new Float32Array(n*4),4);
 const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),n);
 const g=sprig.geometry,points=g.attributes.position,weights=g.attributes._wind;
 let seed=index+379;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<n;i++){
  const id=g.index.getX(Math.floor(r()*g.index.count));
  stem.position.fromBufferAttribute(points,id).applyMatrix4(sprig.matrixWorld);
  stem.position.addScaledVector(V(r()-.5,r()-.5,r()-.5),.245/scale);
  wind.setXYZW(i,weights.getX(id),weights.getY(id),weights.getZ(id),1);
  stem.rotation.set(r()*6.28,r()*6.28,r()*6.28);
  const s=(.097+.154*r())/scale;
  stem.scale.set(s,s*(.81+.22*r()),s);stem.updateMatrix();mesh.setMatrixAt(i,stem.matrix);
  mesh.setColorAt(i,new T.Color([0xfffbf9,0xffccd9,0xffeddb,0xffc5dc][i%4]));
 }
 geo.setAttribute('_wind',wind);mesh.name='Sakura · deep bloom';return mesh;
}


// Folded, veined leaves in staggered whorls, anchored to the same moving twigs as the flowers.
function leafWhorls(sprig,index,k,mobile){
 const xyz=[],rgb=[],idx=[];
 function add(p,c){xyz.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b)}
 let seed=5771+index*103;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let j=0;j<16;j++){
  const a=j*2.39996,dx=Math.cos(a),dz=Math.sin(a),s=.51+.57*random(),slope=random()*1.47-.54;
  const tint=new T.Color([0x95af47,0x8bba66,0x41865a,0x619959,0x7c9555,0xba7955][j%6]);
  const base=xyz.length/3;
  for(let row=0;row<=4;row++){
   const f=row*.25,w=(.021+.179*Math.sin(f*Math.PI))*s,r=.036+s*f;
   for(const u of [-1,0,1]){
    const mid=u===0;
    add(V(dx*r-dz*w*u,r*slope+s*(.23*Math.sin(f*2.7)+.072*Math.abs(u))+.046*u*f,dz*r+dx*w*u),tint.clone().multiplyScalar((.38+.84*f)*(mid?1.29:1)));
   }
   if(row)for(let side=0;side<2;side++){
    const at=base+(row-1)*3+side;idx.push(at,at+1,at+3,at+3,at+1,at+4);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();
 const count=mobile?460:918,wind=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
 const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),count);
 const src=sprig.geometry,p=src.attributes.position,w=src.attributes._wind,obj=new T.Object3D();
 for(let i=0;i<count;i++){
  const id=src.index.getX(Math.floor(random()*src.index.count));
  obj.position.fromBufferAttribute(p,id).applyMatrix4(sprig.matrixWorld);
  const h=(.107+random()*.158)/k;
  obj.position.y-=.43*h;
  obj.scale.setScalar(h);obj.rotation.set(random()-.5,random()*6.28,random()-.5);obj.updateMatrix();
  mesh.setMatrixAt(i,obj.matrix);wind.setXYZW(i,w.getX(id),w.getY(id),w.getZ(id),1);
 }
 g.setAttribute('_wind',wind);mesh.name='Sakura · leaf sprays';return mesh
}


function plantCherry(scene,asset,slot,index,bounds) {
  const model=asset.clone(true), root=new T.Group();
  const k=slot.height/(bounds.max.y-bounds.min.y);
  // The bounding box is asymmetric; anchor at the trunk, not the crown.
  root.position.set(slot.x,slot.ground,slot.z);
  root.rotation.y=index*1.12;
  root.scale.set(k*.996,k*1.075,k*.996);
  const time={value:0},gust={value:0};
  const sprig=model.getObjectsByProperty('isMesh',true).find(m=>m.material.name.startsWith('cherry_twig'));
  const whorls=leafWhorls(sprig,index,k,matchMedia("(max-width: 700px), (pointer: coarse)").matches);
  const cluster=canopy(sprig,index,matchMedia('(max-width: 700px), (pointer: coarse)').matches,k);
  const buds=cherryFlowers(sprig,index,!!model.getObjectByName('blossom_lod1'));
  model.position.set(0,-bounds.min.y-.16,0);
  const {lightGarden}=scene.userData;
  model.traverse(part=>{ if (part.isMesh) bendBranches(part,time,gust,lightGarden); });
  model.add(whorls);bendBranches(whorls,time,gust,lightGarden);whorls.material.color.set(0xe0ffd9);whorls.material.emissive.set(0x081005);
  model.add(cluster);bendBranches(cluster,time,gust,lightGarden);
  cluster.material.color.set(0xfff5f8);cluster.material.emissive.set(0x230912);
  model.add(buds);
  bendBranches(buds,time,gust,lightGarden);
  buds.material.color.set(0xfffafb);
  buds.material.emissive.set(0x24111a);
  root.add(model);
  const petals=petalShower(slot,index,lightGarden);
  scene.add(root,petals.mesh);
  scene.userData.hangLanterns(slot,root,model,buds,index);
  (scene.userData.assetTicks ||= []).push((t,dt,hover)=>{
    time.value=t;
    slot.gust=Math.max(0,slot.gust-dt*.225);
    gust.value+=((hover===slot.spot?.46:0)+slot.gust*1.38-gust.value)*(1-Math.exp(-dt*6));
    petals.tick(t,slot.gust);
  });
  slot.fallback.visible=false;
}

function petalShower({x,z,ground,height:h},index,lightGarden) {
  const geometry=window.qingyuGarden.petal();
  const silk=lightGarden(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),{cast:false});
  const mesh=new T.InstancedMesh(geometry,silk,90);
  mesh.position.set(x,ground,z);
  mesh.boundingSphere=new T.Sphere(V(0,h*.45,0),h);
  const dummy=new T.Object3D(), {sin,cos,PI}=Math;
  for(let i=0;i<90;++i) mesh.setColorAt(i,new T.Color([0xffc0bc,0xffe8cf,0xff9fa6,0xfff6ed][i%4]));
  function tick(t,gust){
    mesh.count=gust>0?90:15;
    for(let i=0;i<mesh.count;++i){
      const a=i*2.4+index, f=i<15?(t*.152+i*.618)%1:Math.min(1,Math.max(0,(1-gust)*1.53-(i%13)*.036));
      const radius=h*(.24+.19*sin(i*4));
      const r=(.047+.018*sin(i*1.2))*Math.sqrt(sin(f*PI));
      dummy.position.set(radius*cos(a)+f*1.96+.37*sin(i+t*2),h*(.61+.14*cos(i))*(1-f)+.07*sin(t*2+i),radius*sin(a)+.51*cos(a+t));
      dummy.rotation.set(i+f*11,t*1.9+i,t*.94+i);
      dummy.scale.setScalar(r);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mesh,tick};
}

export async function installLandscapeAssets(scene,renderer,invalidate) {
  const decoder=new KTX2Loader().setTranscoderPath('./src/vendor/three/libs/basis/').setWorkerLimit(2).detectSupport(renderer);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(decoder);
  const suffix=matchMedia('(max-width: 700px), (pointer: coarse)').matches?'-mobile':'';
  const load=async (name,apply)=>{
    const asset=await loader.loadAsync(`./public/models/${name}${suffix}.glb`);
    apply(asset.scene);
    invalidate();
  };
  const results=await Promise.allSettled([
    ...['rock-outcrop','mossy-rocks','tree-fern'].map(id=>load(id,model=>dressShore(scene,id,model))),
    load('lighthouse',model=>{
      const slot=scene.userData.lighthouseSlot;
      scene.add(paintTower(model,slot));
      slot.fallback.visible=false;
    }),
    load('cherry-blossom-tree',model=>{
      const bounds=new T.Box3().setFromObject(model);
      scene.userData.cherrySlots.forEach((slot,i)=>plantCherry(scene,model,slot,i,bounds));
    }),
    ...scene.userData.exploreSlots.map(slot=>load(slot.id,model=>installPlayfulAsset(scene,model,slot))),
    load('kohaku-koi',model=>installKoi(scene,model))
  ]);
  scene.userData.refreshSun();
  invalidate();
  decoder.dispose();
  for(const r of results) if (r.status==='rejected') console.warn('场景素材未能载入，保留原景观。',r.reason);
}

// Ground each asset by its measured bounds, sharing geometry across the coast.
function dressShore(scene,id,model){
  const {heightAt}=scene.userData;
  scene.userData.assetTicks ||= [];
  const cliff=id==='rock-outcrop',fern=id==='tree-fern';
  const b=new T.Box3().setFromObject(model),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
  model.position.sub(V(center.x,b.min.y,center.z));
  const template=new T.Group();template.add(model);
  const rows=cliff?[
    [14,-35,10,3.1,.55],[22,-34,8,2.85,-.63],[27,-37,9,4.6,.82],[-38,-54,14,5.1,.5],[-31,-52,10,4.3,1.3],
    [13,31,14,5.7,.4],[18,36,17,7,1.32],[-18,34,13,6,-.38],[-23,33,14,5,.74]
  ]:fern?[[3.5,-3.8,.92],[-3.9,-4.5,.87],[5,-2.5,1.17],[-5,2,.87],[4.45,5.55,.83],[-4.9,6.4,.85],[3.8,10.2,.96],[-6.2,11,1.15]]:
    [[2.65,-4.4,1.5],[-3.1,-4.65,1.84],[3.43,4.88,1.74],[-2.14,4.32,.86],[-4.25,6.5,1.65],[1.83,6.96,1.34],[4.1,7.5,2],[-4,8.8,2.1],[4.36,10.6,2.3]];
  model.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    if(m.color)m.color.multiply(new T.Color(cliff?0xaac3ef:fern?0xb4efcd:0xc4d5de));
    if(cliff){
      m.onBeforeCompile=s=>{
        s.vertexShader='varying float altitude;\n'+s.vertexShader.replace('#include <project_vertex>',`altitude=(modelMatrix*vec4(transformed,1.)).y;\n#include <project_vertex>`);
        s.fragmentShader='varying float altitude;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.17,.32),.39);
          diffuseColor.rgb+=vec3(.54,.33,.31)*smoothstep(6.,19.,altitude);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.52,.61),.45*exp(-abs(altitude)*.52));`);
      };
    }
  });
  rows.forEach(([x,z,w,h,angle],i)=>{
    const a=template.clone();a.scale.set(w/size.x,h?h/size.y:w/size.x,w/size.x);
    a.rotation.y=angle??i*2.4;
    a.position.set(x,cliff?-.67:heightAt(x,z)-.105*w,z);
    scene.add(a);
    if(fern)scene.userData.assetTicks.push(t=>a.rotation.z=.03*Math.sin(t*1.4+x)+.012*Math.sin(t*2.1+z));
  });
}
