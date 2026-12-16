// Local lanterns use shared instanced geometry and a soft, depth-tested corona.
window.bayLamps=function(scene,night,dusk,surface){
 const T=THREE,spots=[],posts=[],cords=[],finials=[],shades=[];
 const metal=new T.MeshStandardMaterial({color:0x813e22,metalness:.32,roughness:.54});
 const glass=new T.MeshStandardMaterial({color:0xffdeb2,emissive:0xff9b3e,roughness:.53});
 glass.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float rib=abs(fract(vUv.y*12.)-.5);
    float paper=.64+.38*smoothstep(.02,.091,rib);
    totalEmissiveRadiance*=paper*(.43+1.03*pow(sin(vUv.y*3.14159),2.));
    diffuseColor.rgb*=paper;
  `)
 };
 glass.defines={USE_UV:''};
 const wood=new T.MeshStandardMaterial({color:0x653827,roughness:.73});
 const count=64,source=document.createElement('canvas');source.width=source.height=count;
 const ctx=source.getContext('2d'),rad=ctx.createRadialGradient(32,32,0,32,32,32);
 for(const [i,a] of [[0,1],[.09,.79],[.23,.39],[.48,.13],[1,0]])rad.addColorStop(i,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=rad;ctx.fillRect(0,0,count,count);
 const glowTex=new T.CanvasTexture(source);
 function batch(rows,geo,mat){
  if(!rows.length)return;
  const m=new T.InstancedMesh(geo,mat,rows.length),o=new T.Object3D();
  rows.forEach(([x,y,z,u,w,d],i)=>{o.position.set(x,y,z);o.scale.set(u,w,d);o.updateMatrix();m.setMatrixAt(i,o.matrix)});
  m.name='海湾 · 灯饰';scene.add(m);
 }
 function addLight(x,y,z,r){
  const p=new T.Vector3(x,y,z);spots.push([p,r]);
  shades.push([x,y,z,r*.88,r*1.19,r*.88]);
  for(const sign of [-1,1])finials.push([x,y+r*1.11*sign,z,r*.61,.027,r*.61]);
 }
 for(const side of [-1,1]){
  for(const [x,z] of [[1.34,4.34],[1.57,6.87],[4.21,7.42],[4.9,12.4],[5.8,17.1],[7.86,6.71]]){
   const a=x*side,y=surface(a,z);if(y<.7)continue;
   posts.push([a,y+.29,z,.041,.65,.041]);
   addLight(a,y+.737,z,.112);finials.push([a,y+.902,z,.149,.082,.149])
  }
 }
 const firefly=[];
 scene.userData.hangLanterns=(slot,root,model,buds,index)=>{
  root.updateMatrixWorld(true);
  const choices=[],matrix=new T.Matrix4(),pos=new T.Vector3();
  for(let i=0;i<buds.count;i+=2){
   buds.getMatrixAt(i,matrix);pos.setFromMatrixPosition(matrix).applyMatrix4(buds.matrixWorld);
   if(pos.y<slot.ground+slot.height*.27||pos.y>slot.ground+slot.height*.82)continue;
   if(i%6===0)firefly.push(pos.clone());
   choices.push(pos.clone());
  }
  const used=[];
  for(let j=0;j<14;j++){
   const angle=j*2.39996+index,dist=slot.height*(.31+.07*Math.sin(j*3.9)),dir=new T.Vector3(Math.sin(angle),0,Math.cos(angle));
   const target=new T.Vector3(slot.x,slot.ground+slot.height*(.48+.18*Math.sin(angle*3)),slot.z).addScaledVector(dir,dist);
   let best=Infinity,chosen;
   for(const q of choices){
    const r=q.distanceToSquared(target);if(r<best&&!used.some(p=>q.distanceToSquared(p)<.95)){chosen=q;best=r}
   }
   if(!chosen)continue;
   used.push(chosen);
   const length=.36+.54*(.5+.5*Math.cos(angle*2.17));
   const {x,y,z}=chosen;
   cords.push([x,y-length*.5,z,.007,length,.007]);
   addLight(x,y-length,z,.069+.038*(.5+.5*Math.sin(angle)));
  }
  if(index===scene.userData.cherrySlots.length-1)finish()
 };
 const sprites=[];
 function finish(){
  batch(posts,new T.CylinderGeometry(.8,1,1,9),wood);
  batch(cords,new T.CylinderGeometry(1,1,1,5),metal);
  batch(finials,new T.CylinderGeometry(.47,1,1,12),metal);
  batch(shades,new T.SphereGeometry(1,16,10),glass);
  for(const [small,list] of [[false,spots.map(o=>o[0])],[true,firefly]]){
   const g=new T.BufferGeometry().setFromPoints(list);
   const glow=new T.PointsMaterial({map:glowTex,size:small?.42:2.2,color:small?0xffd68a:0xff9a47,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,fog:false});
   const halo=new T.Points(g,glow);halo.renderOrder=4;halo.name='花间灯晕';scene.add(halo);
   const light=new T.Points(g,new T.PointsMaterial({map:glowTex,size:small?.113:.754,color:0xffefb8,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));
   light.renderOrder=5;scene.add(light);sprites.push({glow,light:light.material,small})
  }
 }
 (scene.userData.assetTicks ||= []).push(t=>{
  const intensity=night.value+.59*dusk.value;
  glass.emissiveIntensity=.11+2.71*intensity;
  for(const {glow,light,small} of sprites){
   glow.opacity=intensity*(small?.59:.79)*(.97+.03*Math.sin(t*1.6));light.opacity=intensity*(small?.94:.79)
  }
 });
}
