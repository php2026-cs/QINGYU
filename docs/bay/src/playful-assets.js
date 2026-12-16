const T=window.THREE;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));

// Keep the original UV maps and surface detail while giving the park one
// palette. Shared source materials remain shared after painting.
function repaint(model,palette) {
  const cache=new Map(), lamps=[];
  model.traverse(part=>{
    if(!part.isMesh)return;
    const source=part.material;
    if(!cache.has(source)){
      const name=source.name.replace(/_l[12]$/,'');
      let m;
      if(name==='bulb'){
        m=new T.MeshBasicMaterial({color:0xffce7a});
        lamps.push(m);
      }else{
        m=source.clone();
        m.metalness=Math.min(m.metalness,.28);
        m.roughness=Math.max(.46,m.roughness);
        m.normalScale?.setScalar(.5);
        if(palette[name])m.color.set(palette[name]);
        if(m.transmission>0){
          m.transmission=0;
          m.transparent=true;m.opacity=.42;m.depthWrite=false;
          m.color.set(0xffd49b);
        }
      }
      cache.set(source,m);
    }
    part.material=cache.get(source);
  });
  return lamps;
}

let glowMap;
function glints(positions,size) {
  if(!glowMap){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=64;
    const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,255,255,1)');
    g.addColorStop(.13,'rgba(255,247,225,.98)');
    g.addColorStop(.3,'rgba(255,225,170,.3)');
    g.addColorStop(1,'rgba(255,205,135,0)');
    c.fillStyle=g;c.fillRect(0,0,64,64);
    glowMap=new T.CanvasTexture(canvas);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const material=new T.PointsMaterial({
    map:glowMap,color:0xffd895,size,transparent:true,opacity:.65,
    blending:T.AdditiveBlending,depthWrite:false,alphaTest:.004
  });
  return new T.Points(geometry,material);
}

function fit(scene,model,slot) {
  model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model);
  const root=new T.Group();
  root.name=slot.id+'-landmark';
  const onGrass=slot.id==='red-fox'||slot.id==='park-bench';
  root.position.set(slot.x,slot.ground+(onGrass?-.012:.04),slot.z);
  root.rotation.y=slot.turn;
  root.scale.setScalar(slot.height/(bounds.max.y-bounds.min.y));
  model.position.y-=bounds.min.y;
  root.add(model);scene.add(root);
  slot.root=root;slot.model=model;
  return root;
}

// Gondolas share their geometry. Update instance matrices after the joints
// move, instead of issuing one draw call for every cabin part.
function instanceParts(root,parts) {
  root.updateWorldMatrix(true,true);
  const buckets=new Map(),inverse=new T.Matrix4(),matrix=new T.Matrix4();
  for(const part of parts){
    const key=part.geometry.uuid+part.material.uuid;
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(part);
    part.visible=false;
  }
  const sets=[...buckets.values()].map(items=>{
    const mesh=new T.InstancedMesh(items[0].geometry,items[0].material,items.length);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
    return {mesh,items};
  });
  const update=()=>{
    root.updateWorldMatrix(true,true);
    inverse.copy(root.matrixWorld).invert();
    for(const {mesh,items} of sets){
      items.forEach((part,i)=>mesh.setMatrixAt(i,matrix.multiplyMatrices(inverse,part.matrixWorld)));
      mesh.instanceMatrix.needsUpdate=true;
    }
  };
  update();
  for(const {mesh} of sets){
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius+=3;
  }
  return update;
}

function terrace(scene,slot) {
  const r=slot.id==='ferris-wheel'?4.65:slot.id==='carousel'?3.9:2.7;
  const g=new T.CylinderGeometry(r,r*1.18,1.2,80,1);
  const material=new T.MeshLambertMaterial({color:0xd8b98b});
  const base=new T.Mesh(g,material);
  base.position.set(slot.x,slot.ground-.55,slot.z);
  scene.add(base);
  const {group,cyl,bar,ball,batch}=window.qingyuClay;
  const detail=group(scene,slot.x,slot.ground+.061,slot.z);
  for(let i=0;i<64;i++){
    const a=i*tau/64;
    const tile=bar(detail,i%3===0?'#cc9b78':'#f0d7af',r*Math.sin(a),.015,r*Math.cos(a),.41,.08,.18);
    tile.rotation.y=a;
  }
  for(const side of [-1,1]){
    const x=side*(r-.45),z=-r*.47;
    cyl(detail,'#8e5942',x,.59,z,.036,1.18,1,12);
    cyl(detail,'#ffc784',x,1.24,z,.114,.23,1,12);
    cyl(detail,'#b36e3b',x,1.39,z,.16,.085,.4,12);
    ball(detail,'#ffd393',x,1.48,z,.048);
  }
  batch(detail);
  const glow=glints([-r+.45,1.29,-r*.47,r-.45,1.29,-r*.47],.48);
  detail.add(glow);
  return glow;
}

function ferris(scene,model,slot) {
  const lamps=repaint(model,{
    white:0xffdfae,grey:0xb97f58,red:0xff352b,blue:0x1dbdde,
    yellow:0xffb01d,seat:0xa15e53,dark:0x563d48,deck:0xc08b57,concrete:0xe4c6a2,cable:0xb98258
  });
  fit(scene,model,slot);
  const wheel=model.getObjectByName('wheel');
  const cabins=wheel.children.filter(n=>/^gondola_\d+$/.test(n.name));
  const parts=cabins.flatMap(g=>g.children.filter(n=>n.isMesh));
  const sync=instanceParts(model,parts);
  const pts=[];
  for(let i=0;i<96;i++){
    const a=i*tau/96;
    for(const z of [-1.26,1.26])pts.push(18.35*Math.sin(a),18.35*Math.cos(a),z);
  }
  const glow=glints(pts,.43);
  wheel.add(glow);
  const rim=new T.Mesh(new T.TorusGeometry(18.35,.053,5,156),new T.MeshBasicMaterial({color:0xffc568,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
  rim.position.z=1.14;wheel.add(rim);
  const twin=rim.clone();twin.position.z=-1.14;wheel.add(twin);
  const rays=[];
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    for(let j=0;j<9;j++){
      const r=2.15+j*1.73;
      rays.push(r*Math.sin(a),r*Math.cos(a),-1.01);
    }
  }
  const stars=glints(rays,.44);
  wheel.add(stars);
  const plaza=terrace(scene,slot);
  slot.wheel=wheel;slot.cabins=cabins;
  slot.onTap=()=>{
    slot.bright=!slot.bright;
    return slot.bright?'摩天轮亮起了，星光绕着你慢慢转。':'灯光柔和下来，摩天轮仍在慢慢转。';
  };
  (scene.userData.assetTicks ||= []).push((t,dt,hover)=>{
    const angle=t*.038+.12;
    wheel.rotation.z=angle;
    // Every cabin hangs from a bearing. Counter-rotation keeps its floor level.
    cabins.forEach(g=>g.rotation.z=-angle);
    const warm=.48+.4*scene.userData.twilight.value+(slot.bright?.83:0)+(hover===slot.spot?.26:0);
    lamps.forEach(m=>m.color.setRGB(1.2+warm,.48+warm*.42,.12+warm*.2));
    const dusk=scene.userData.twilight.value;
    rim.material.opacity=.64*dusk+.27*scene.userData.sunset.value+(slot.bright?.26:0);
    glow.material.opacity=.48+warm*.36+.24*dusk;
    glow.material.size=(slot.bright?1.12:.44)+dusk*1.49+scene.userData.sunset.value*.61;
    stars.visible=slot.bright||dusk>.5;
    stars.material.opacity=(slot.bright?.91:.48)+.13*Math.sin(t*1.8);
    stars.material.size=slot.bright?1.18:.86;
    plaza.material.opacity=.38+warm*.25;
    sync();
  });
}

function carousel(scene,model,slot) {
  const lamps=repaint(model,{
    red:0xff4730,cream:0xffe3b2,gold:0xffaf38,grey:0xbe8c70,
    panels:0xffe3bd,concrete:0xe2c4a2,hazard:0xe5bd8b,mirror:0xcea8a0,
    p_teal:0x27d4bd,p_green:0x99b785,p_pink:0xff6394,p_blue:0x4ca3ff,
    p_cream:0xf4d29b,dark:0x72534c
  });
  fit(scene,model,slot);
  const platform=model.getObjectByName('platform');
  const seats=platform.children.filter(n=>/^seat_(inner|outer)_\d+$/.test(n.name));
  const rests=seats.map(n=>n.position.y);
  const parts=[];
  platform.traverse(n=>{if(n.isMesh)parts.push(n)});
  const sync=instanceParts(model,parts);
  const pts=[];
  for(let i=0;i<48;i++){
    const a=i*tau/48;
    pts.push(6.95*Math.sin(a),5.04,6.95*Math.cos(a));
  }
  const glow=glints(pts,.18);
  model.add(glow);
  const plaza=terrace(scene,slot);
  slot.platform=platform;slot.seats=seats;
  slot.onTap=()=>{
    slot.bright=!slot.bright;
    return slot.bright?'木马亮起了暖灯，给自己留一圈慢悠悠的时间。':'旋转木马换回了柔和的灯光。';
  };
  (scene.userData.assetTicks ||= []).push((t,dt,hover)=>{
    platform.rotation.y=t*.113;
    seats.forEach((n,i)=>n.position.y=rests[i]+.17*Math.sin(t*1.08+i*.84));
    const light=.32+scene.userData.twilight.value*.5+(slot.bright?.7:0)+(hover===slot.spot?.25:0);
    lamps.forEach(m=>m.color.setRGB(1.2+light,.58+light*.38,.2+light*.2));
    glow.material.opacity=.38+light*.35;
    glow.material.size=(slot.bright?.62:.24)+.47*scene.userData.twilight.value;
    plaza.material.opacity=.4+light*.32;
    sync();
  });
}

function windmill(scene,model,slot) {
  repaint(model,{
    stone:0xffd4a5,green:0x58ce9e,timber:0xbc8058,white:0xffe7b9,
    cap:0xf04e32,iron:0x8d6159,dark:0x704c41,glass:0xffd096
  });
  fit(scene,model,slot);
  const sails=model.getObjectByName('sails'),cap=model.getObjectByName('cap');
  terrace(scene,slot);
  slot.sails=sails;slot.breeze=0;
  slot.onTap=()=>{
    slot.breeze=1;
    return '送来一阵风，风车接住了它。';
  };
  let turn=.18;
  (scene.userData.assetTicks ||= []).push((t,dt,hover)=>{
    slot.breeze=Math.max(0,slot.breeze-dt*.15);
    turn+=dt*(.13+.42*slot.breeze+(hover===slot.spot?.07:0));
    sails.rotation.z=turn;
    cap.rotation.y=.04*Math.sin(t*.13);
  });
}

function bench(scene,model,slot) {
  repaint(model,{park_bench:0xffd4a6});
  fit(scene,model,slot);
  const points=glints(new Array(40*3).fill(0),.045);
  points.position.set(slot.x,slot.ground,slot.z);
  points.material.color.set(0xffe2a7);
  points.material.opacity=0;
  scene.add(points);
  slot.onTap=()=>{
    slot.curious=1;
    return '这张长椅为你留着。可以先什么都不做。';
  };
  (scene.userData.assetTicks ||= []).push((t,dt,hover)=>{
    slot.curious=Math.max(0,slot.curious-dt*.12);
    const p=points.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=i*2.399+t*.31;
      const r=.42+(i%7)*.17;
      p.setXYZ(i,Math.cos(a)*r,.5+.86*(.5+.5*Math.sin(t*.61+i)),Math.sin(a)*r*.62);
    }
    p.needsUpdate=true;
    points.material.opacity=slot.curious*.83+(hover===slot.spot?.24:0);
  });
}

function fox(scene,model,slot) {
  repaint(model,{'red-fox':0xffe0bd});
  const root=fit(scene,model,slot);
  const bones=['head','tail','tail1','ear_L','ear_R'].map(name=>model.getObjectByName(name));
  const rest=bones.map(n=>n?.quaternion.clone());
  const axis=V(0,1,0),q=new T.Quaternion();
  slot.onTap=()=>{
    slot.curious=1;
    return '小狐狸听见你了，正歪着头看过来。';
  };
  (scene.userData.assetTicks ||= []).push((t,dt,hover)=>{
    slot.curious=Math.max(0,slot.curious-dt*.18);
    const attention=Math.max(slot.curious,hover===slot.spot?.65:0);
    const turns=[.13*Math.sin(t*.62)+attention*.25,
      (.07+.22*attention)*Math.sin(t*2.2),.1*Math.sin(t*2.2+.7),
      .05*Math.sin(t*1.8)+attention*.08,-.05*Math.sin(t*1.8+.5)-attention*.08];
    bones.forEach((n,i)=>{
      if(n)n.quaternion.copy(rest[i]).multiply(q.setFromAxisAngle(axis,turns[i]));
    });
    root.scale.y=root.scale.x*(1+.006*Math.sin(t*1.9));
  });
}

export function installPlayfulAsset(scene,model,slot) {
  ({'ferris-wheel':ferris,carousel,windmill,'park-bench':bench,'red-fox':fox})[slot.id](scene,model,slot);
  slot.spot.enabled=true;
}

export function installKoi(scene,asset) {
  asset.updateMatrixWorld(true);
  const mesh=asset.getObjectsByProperty('isMesh',true)[0];
  // Use the mesh frame so the asset's display yaw doesn't skew the swim axis.
  const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrix).rotateY(Math.PI/2);
  geometry.computeBoundingBox();
  const bounds=geometry.boundingBox;
  const center=bounds.getCenter(V()),size=bounds.getSize(V());
  geometry.translate(-center.x,-center.y,-center.z);
  const length=size.z,k=.63/length;
  const material=new T.MeshLambertMaterial({map:mesh.material.map,color:0xfffaf0,side:T.DoubleSide});
  const time={value:0};
  material.onBeforeCompile=s=>{
    s.uniforms.fishTime=time;
    s.vertexShader='uniform float fishTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float rear=smoothstep(${-length*.24},${length*.44},position.z);
      transformed.x+=sin(fishTime*4.2+position.z*14.)*rear*rear*${length*.055};
    `);
  };
  const fish=scene.userData.pondFish.map((old,i)=>{
    old.p.visible=false;
    const body=new T.Mesh(geometry,material);
    body.scale.setScalar(k*(.84+i%3*.16));
    scene.add(body);
    return {body,old};
  });
  (scene.userData.assetTicks ||= []).push((t,dt)=>{
    time.value=t;
    for(const {body,old} of fish){
      body.position.copy(old.p.position);
      body.position.y=1.298+.016*Math.sin(t*1.3+old.a);
      body.rotation.set(.018*Math.sin(t*2+old.a),old.p.rotation.y, .02*Math.cos(t*2+old.a));
    }
  });
  scene.userData.detailedKoi=fish;
}
