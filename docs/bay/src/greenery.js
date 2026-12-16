(() => {
 const T=window.THREE,{cos,sin,PI}=Math;
 let seed=712531;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // The crown, hanging ivy and tiny fir boughs are instanced before batching.
 const lambert=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 function spray(kind){
  const xyz=[],rgb=[],id=[];
  const leaf=(x,y,z,theta,d,h,w,c)=>{
   const i=xyz.length/3,a=cos(theta),b=sin(theta);
   const v=(u,f,l,k)=>{xyz.push(x+a*d*f-b*w*u,y+h*f+l*w,z+b*d*f+a*w*u);rgb.push(c.r*k,c.g*k,c.b*k)};
   v(0,0,0,.52);v(-1,.51,.42,.88);v(0,.52,.17,.96);v(1,.51,.41,.92);v(0,1,0,1.2);
   for(let q of [0,1,2,0,2,3,1,4,2,2,4,3])id.push(i+q)
  };
  const tint=(a,b,v)=>new T.Color(a).lerp(new T.Color(b),v);
  if(kind==='sakura'){
   for(let k=0;k<95;k++){
    const a=k*2.3999,r=Math.sqrt(rnd()),x=r*sin(a),z=r*cos(a),y=.62-.9*r*r+rnd()*.46;
    const c=tint(0xfe5576,0xfff3e4,.21+.54*rnd()+.23*y);
    for(let j=0;j<5;j++)leaf(x,y,z,j*1.257+a,.144+rnd()*.129,rnd()*.22-.056,.11,c)
   }
  }else if(kind==='fir'){
   for(let k=0;k<55;k++){
    const t=k/55,dir=k*2.39996,b=.7*(1-t)+.16;
    for(let n=0;n<8;n++){
     const f=n/8,r=b*f,angle=dir+.41*(n%2?1:-1);
     leaf(r*cos(dir),t-.18*r,r*sin(dir),angle,b*(.27+.18*rnd()),.09+rnd()*.15,.082,tint(0x225149,0x8bb95b,.28*f+.58*t+.1*rnd()))
    }
   }
  }else{
   for(let n=0;n<32;n++){
    const a=n*2.39996,r=rnd()*.82;
    leaf(cos(a)*r,.12*sin(a),sin(a)*r,a,.47*rnd()+.23,rnd()*.55-.19,.184,tint(0x275d46,0xbcdb6b,rnd()))
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(id);g.computeVertexNormals();return g
 }
 const clumps={fir:spray('fir'),sakura:spray('sakura'),leaf:spray('leaf')};
 const cliff=new T.IcosahedronGeometry(1,1);
 let p=cliff.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const k=1+.134*sin(5*x+3*y-6*z)+.055*cos(11*z+y);
  p.setXYZ(i,x*k+.09*y,y*k,z*k)
 }
 cliff.computeVertexNormals();
 const shale=new T.MeshStandardMaterial({roughness:.96,flatShading:true});
 window.sprig=(root,kind,x,y,z,w,h,d,tint='#ffffff')=>{
  const rock=kind==='rock';
  const m=new T.Mesh(rock?cliff:clumps[kind],rock?shale:lambert);
  m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.y=rnd()*6.28;m.userData.tint=tint;root.add(m);return m
 };
 window.isleFinish=(model,clock,name)=>{
  const copies=new Map();
  model.island.traverse(o=>{
   if(!o.isMesh||!o.material.isMeshStandardMaterial)return;
   if(!copies.has(o.material)){
    const m=o.material.clone();m.roughness=Math.max(.62,m.roughness);
    m.onBeforeCompile=s=>{
     s.vertexShader='varying vec3 surfacePoint;\n'+s.vertexShader.replace('#include <project_vertex>',`
       vec4 stage=vec4(transformed,1.);
       #ifdef USE_INSTANCING
        stage=instanceMatrix*stage;
       #endif
       surfacePoint=stage.xyz;
       #include <project_vertex>`);
     s.fragmentShader='varying vec3 surfacePoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 at=surfacePoint;
       float grain=sin(at.y*53.+sin(13.*at.x)*.55+sin(17.*at.z)*1.1);
       float patina=sin(dot(at,vec3(8.,5.,6.))+.92*sin(at.x*9.13));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.23,.64,.13))),-.19);
       diffuseColor.rgb*=.965+.05*grain+.081*patina;
       diffuseColor.rgb*=mix(vec3(.56,.64,.73),vec3(1.),smoothstep(-2.,.23,at.y));
     `)
    };
    copies.set(o.material,m)
   }
   o.material=copies.get(o.material)
  })
 };
 window.duneGrass=(scene,clock,night,surface,grove)=>{
  const coords=[],colors=[],tips=[],faces=[];
  const push=(x,y,z,c,k,b)=>{coords.push(x,y,z);colors.push(c.r*k,c.g*k,c.b*k);tips.push(b)};
  for(let i=0;i<4100;i++){
   const x=(1.96+Math.pow(rnd(),1.27)*10)*(i%2?1:-1),z=-5.5+16*rnd();
   if(surface(x,z)<.47||grove.clear(x,z)||cos(x*2-z)+sin(1.4*z+x*1.77)<-.63)continue;
   const y=surface(x,z)-.03, len=(.17+rnd()*.34)*(.82+.34*sin(x-z));
   const c=new T.Color(0x42896c).lerp(new T.Color(0xbfc85e),.4+.27*sin(x*2.+z)+.25*rnd());
   for(let k=0;k<7;k++){
    const a=rnd()*PI*2,dx=sin(a),dz=cos(a),h=len*(.39+.71*rnd()),w=.004+rnd()*.0065,tilt=.16+.61*rnd(),offset=rnd()*.074;
    for(let j=0;j<5;j++){
     const f=j/4,span=offset+tilt*f*f*h,side=(1-f*f)*w,base=coords.length/3;
     for(let u of [-1,1])push(x+span*dx+side*dz*u,y+h*f*(1-.19*f),z+span*dz-side*dx*u,c,(.16+f*.87)*(1+.087*u),h*f*f);
     if(j)faces.push(base-2,base-1,base,base-1,base+1,base)
    }
    if(k===0&&rnd()>.43){
     const c=new T.Color(0xffe1a2);
     for(let j=0;j<11;j++){
      const f=j/11,r=(.014+.016*sin(f*3.14)),b=coords.length/3;
      const xx=x+(offset+tilt*h+.045*f)*dx,zz=z+(offset+tilt*h+.045*f)*dz;
      for(let u of [0,-1,1])push(xx+u*dz*r*.42+dx*r, y+h*.81+.123*f+(u===0?0:.032),zz-u*dx*r*.42+dz*r,c,.87+f*.25,h+.054*f);
      faces.push(b,b+1,b+2)
     }
    }
   }
  }
  const g=new T.BufferGeometry();g.setIndex(faces);
  for(const [key,data,size] of [['position',coords,3],['color',colors,3],['sway',tips,1]])g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  g.computeVertexNormals();
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  m.onBeforeCompile=s=>{
   s.uniforms.breeze=clock;
   s.vertexShader='uniform float breeze;attribute float sway;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    float gust=sin(position.x*.83+position.z*.43+breeze*1.8)+.36*cos(position.z*3.8+breeze*2.71);
    transformed.x+=sway*(.14*gust+.117);transformed.z+=sway*.078*gust;`)
  };
  scene.userData.lightGarden(m,{cast:false});
  const field=new T.Mesh(g,m);field.name='海风草甸';scene.add(field);
 }
})();
