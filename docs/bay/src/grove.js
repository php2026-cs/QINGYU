// This garden and the harbor share the coast's camera, lighting and clock.
(() => {
  'use strict';
  const T=window.THREE;
  if(!T)return;
  const {group,put,ball,bar,cyl,rod,polygon,batch,seed,pearl}=window.qingyuClay;
  const {cos,sin,PI,abs,min,max,hypot,exp}=Math,tau=PI*2;
  const clamp=t=>min(1,max(0,t));
  const smooth=t=>(t=clamp(t),t*t*(3-2*t));
  window.coastalGarden=({scene,clock,night,random:R,choose:pick,map,spot,ticks,lit,halo,worn,timber,roots})=>{
    const dark='#563744',honey='#ffbc5b',ivory='#fff2cd',chestnut='#a35742';
    const palette=['#6b5966','#645668','#87696a','#846971','#685666','#977472'];
    const page=new T.PlaneGeometry(1,1,5,5);
    page.translate(0,.5,0);
    const sheet=page.attributes.position;
    for(let j=0;j<sheet.count;j++){
      const x=sheet.getX(j),y=sheet.getY(j);
      sheet.setZ(j,.158*(1-4*x*x)*sin(y*PI)-.056*y*y);
    }
    page.computeVertexNormals();
    const materials=new Map();
    function foliage(name){
      if(materials.has(name))return materials.get(name);
      const mat=new T.MeshLambertMaterial({map:map(name),alphaTest:.37,alphaToCoverage:true,side:T.DoubleSide});
      mat.map.anisotropy=4;
      mat.onBeforeCompile=s=>{
        s.uniforms.breezeTime=clock;
        s.vertexShader='uniform float breezeTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          vec3 transformed=position;
          vec3 center=instanceMatrix[3].xyz;
          float wind=sin(center.x*1.24+center.z*.6+1.67*breezeTime)+.36*cos(center.z+2.59*breezeTime);
          transformed.x+=.024*wind*uv.y*uv.y;
          transformed.z+=.031*wind*uv.y;
        `);
        s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          diffuseColor.rgb*=.82+.41*vMapUv.y;
        `);
      };
      mat.customProgramCacheKey=()=> 'grove-leaves';
      scene.userData.lightGarden(mat,{cast:/^(maple|beech|cedar|fir|branch)/.test(name)});
      materials.set(name,mat);
      return mat;
    }
    function twig(p,id,tint,x,y,z,w,h,yaw,roll=0,pitch=0){
      const g=put(p,page,tint,x,y,z,w,h,w,foliage(id));
      g.rotation.set(pitch,yaw,roll,'YXZ');
      return g;
    }
    // Partition the panorama into sectors so a close-up doesn't draw the
    // forest, bridge and all the harbor façades behind the viewer.
    const sectors=new Map();
    function zone(x,z){
      const k=Math.floor(Math.atan2(x,-z)*4.45);
      if(!sectors.has(k))sectors.set(k,group(scene));
      return sectors.get(k);
    }
    const rocks=Array.from({length:4},(_,i)=>{
      const g=new T.IcosahedronGeometry(1,2),v=g.attributes.position;
      for(let j=0;j<v.count;j++){
        const x=v.getX(j),y=v.getY(j),z=v.getZ(j);
        const k=1+.092*sin(6*x+5*z+i)*cos(3*y-i)+.036*sin(z*14+y*7);
        v.setXYZ(j,x*k,min(y*k,.735+sin(x*4+i)*.042),z*k);
      }
      g.computeVertexNormals();
      return g;
    });
    function stone(p,x,y,z,w,h,d,green=false){
      const shape=pick(rocks),angle=R(-PI,PI);
      const r=put(p,shape,pick(palette),x,y,z,w,h,d,worn);
      r.rotation.y=angle;
      if(green){
        put(p,shape,pick(['#6c924e','#8aa953','#a3b75c','#618943']),x,y+h*.31,z,w*.95,h*.69,d*.94,worn).rotation.y=angle;
        for(let j=0;j<4;j++){
          const a=R(0,tau);
          twig(p,'fern',pick(['#ffffbf','#e3f795','#c8e8a0']),x+w*.53*cos(a),y+.63*h,z+d*.49*sin(a),.58*w,.47*w,a);
        }
      }
    }
    const tile=new T.MeshLambertMaterial({map:map('tiles')});
    tile.map.anisotropy=6;
    const plaster=worn.clone();
    plaster.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 wall;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        wall=position;
      `);
      s.fragmentShader='varying vec3 wall;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float shade=.49*smoothstep(.29,.5,wall.y)+.39*(1.-smoothstep(-.5,-.29,wall.y));
        shade+=.21*smoothstep(.384,.5,abs(wall.x))*step(.48,wall.z);
        diffuseColor.rgb*=vec3(1.)-vec3(1.,1.08,.95)*shade;
      `);
    };
    const shoots=window.qingyuGarden.shoots(scene.userData.lightGarden,clock);
    function woodlandTree(p,x,y,z,H,angle,detail){
      const tree=group(p,x,y-.11,z,H);
      tree.rotation.y=angle;
      tree.rotation.z=R(-.065,.065);
      const broad=R(0,1)<(detail?.64:.43);
      const tone=pick(['#e8f3bb','#f6e9a4','#caecd5','#def3ec','#eaf6c7','#b4e0c4']);
      if(!broad){
        const width=R(.31,.53);
        const species=pick(['cedarA','cedarB']);
        if(!detail){
          window.sprig(tree,"fir",0,.18,0,width*.55,.85,width*.55,tone);
          twig(tree,species,tone,0,0,.033,width,1,0);
          return;
        }
        cyl(tree,'#815546',0,.462,0,.016,.963,.11,9,timber);
        // Radial branches taper independently. Keep openings between tiers.
        for(let j=0;j<28;j++){
          const k=j/28,a=j*2.4+R(-.16,.16),u=sin(a),v=cos(a);
          const d=width*R(.38,.57)*(1-k*.87),h=.23+.716*k;
          const rise=d*(k*.72-R(.03,.36));
          rod(tree,'#69463d',[0,h,0],[u*d*.51,h+rise*.54,v*d*.51],.0028,.18,timber);
          for(let side=0;side<3;side++){
            const len=d*(side===0?1.02:.81+.085*cos(j+side));
            const shade=new T.Color(tone).multiplyScalar(.64+.62*k+.12*cos(j*3.5+side));
            const limb=put(tree,shoots.pine,shade,0,h+.012*side,0,len,len,len,shoots.mat);
            limb.rotation.set(-Math.atan2(rise,d)-.047*side,a+side*2.094,.17*sin(a+side),'YXZ');
          }
        }
        return;
      }
      const skew=R(-.078,.078),fork=[skew,.37,0],bark='#895443';
      const ankle=[skew*.61-.016,.153,.019],wood=detail?branchWood(tree):null;
      if(wood){
        wood.branch([[0,-.06,0],[.006,.058,-.004],ankle,fork,[skew*.52,.804,.03]],.024,.004,19,12);
        for(let j=0;j<6;j++){
          const a=j*2.4,u=cos(a),v=sin(a);
          wood.branch([[.006,.092,0],[u*.037,.035,v*.037],[u*.105,-.021,v*.105]],.013,.003,4,6);
        }
      }else{
        rod(tree,bark,[0,-.06,0],ankle,.024,.72,timber);
        rod(tree,bark,ankle,fork,.018,.76,timber);
        rod(tree,bark,fork,[skew*.52,.804,.03],.014,.21,timber);
      }
      const n=detail?13:6,phase=R(0,tau);
      for(let i=0;i<n;i++){
        const f=i/(n-1),a=phase+2.4*i,rad=(1-f*.91)*R(.22,.36);
        const u=sin(a)*rad+skew*.63,v=cos(a)*rad,b=.50+f*.39+R(-.052,.052);
        const elbow=[u*.54+skew*.5,b-.138,v*.62];
        if(wood){
          wood.branch([[skew*(1-.20*f),.37+f*.18,.013*f],elbow,[u*.91,b-.057,v*.85],[u,b,v]],.011,.0025,8,7);
          wood.branch([elbow,[u*.43-.04*cos(a),b-.076,v*.61],[u*.67,b+.012,v*.82]],.005,.0016,5,5);
        }else rod(tree,bark,fork,[u,b,v],.009,.18,timber);
        const h=R(.211,.332)*(detail?1:1.11),w=h*R(1.24,1.69);
        const shade=new T.Color(tone).multiplyScalar(.55+f*.71-.46*u+.21*v);
        twig(tree,i%2?'maple':'beech',shade,u,b-.42*h,v+.018,w,h,R(-.48,.48),R(-.31,.31),R(-.31,.31));
        // Interleaved leaf sprays break the outside contour of every crown.
        const sprays=detail?14:7;
        for(let j=0;j<sprays;j++){
          const phi=2.4*j+i*1.566;
          const size=w*(.183+.066*sin(i+j*5.223));
          const tuft=window.sprig(tree,'leaf',u+.31*w*sin(phi),b+h*(.19*cos(phi*3.6)+.18),v+.28*w*cos(phi),size,size*.95,size,shade);
          tuft.rotation.x=.52*cos(phi);tuft.rotation.z=.53*sin(phi);
        }
        if(detail){
          const yaw=R(-.74,.74),roll=R(-.32,.32);
          const tuft=put(tree,shoots.broad,shade,u,b+.04*h,v+.023,w*.88,h*.86,h*.68,shoots.mat);
          tuft.rotation.set(-.16,yaw,roll,'YXZ');
        }
      }
      wood?.finish();
    }
    function promontory(p){
      put(p,pearl,'#7c9948',1.47,1.04,0,7.05,1.11,4.013,worn);
      for(let i=0;i<68;i++){
        const a=i*tau/68,x=1.44+6.3*sin(a),z=3.63*cos(a);
        stone(p,x,.237,z,R(.731,1.72),R(.652,1.79),R(.776,1.43),i%4===2);
        stone(p,x*1.1,.069,z*1.31,R(.41,.89),R(.18,.63),R(.39,.78));
      }
      for(let i=0;i<12;i++){
        const x=i<4?R(-3.27,-2.28):R(2.07,6.75);
        woodlandTree(p,x,1.47,R(-1.71,.68),R(1.131,3.81),-.51,false);
      }
      for(let i=0;i<26;i++){
        const x=-4.26+i*.369,y=2.016-((x-.5)**2)*.017;
        cyl(p,chestnut,x,y,2.18,.036,.711,1,6);
        if(i<25)for(const d of [.087,.276])bar(p,'#ffd797',x+.183,y+d,2.18,.407,.049,.05);
        twig(p,'grass1','#ffdaad',x,y-.447,2.45,.96,.62,-.48);
      }
    }
    function rig(boat){
      for(const side of [-1,1]){
        rod(boat,dark,[0,3.43,0],[side*1.15,.349,0],.009);
        bar(boat,'#f8b36a',0,.337,.28*side,2.69,.076,.063);
        bar(boat,'#fff1c4',0,.138,.296*side,2.31,.061,.038);
      }
      for(let k=-2;k<=2;k++){
        cyl(boat,dark,k*.381,.226,.315,.064,.033,1,12).rotation.x=PI/2;
        cyl(boat,honey,k*.381,.226,.34,.044,.028,1,12,lit).rotation.x=PI/2;
      }
      for(let j=1;j<7;j++){
        const f=j/7;
        rod(boat,'#eab481',[.099,.493+2.74*f,.061],[1.112-f*1.042,.491+2.74*f,.061],.006);
      }
      rod(boat,chestnut,[-1.07,.403,0],[1.18,.403,0],.021);
      polygon(boat,'sail-badge','#ed8454',[[.26,1.49],[.421,1.822],[.589,1.49],[.42,1.165]],.014,0,0,.073);
    }
    function villageLight(){
      const pulse={value:-20};
      const glow=new T.MeshBasicMaterial({fog:false});
      glow.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,{clock,night,pulse});
        shader.vertexShader='varying vec2 cabin;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          cabin=instanceMatrix[3].xy;
        `);
        shader.fragmentShader='uniform float clock,night,pulse; varying vec2 cabin;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float lit=sin(floor(cabin.x*1.5)*339.+floor(cabin.y)*33.);
          float sweep=clock-pulse-(cabin.x+9.)*.12;
          float flare=smoothstep(0.,.33,sweep)*(1.-smoothstep(1.1,3.4,sweep));
          vec3 glass=mix(vec3(.078,.156,.22),diffuseColor.rgb, .34+.242*lit+.58*night);
          diffuseColor.rgb=mix(glass,vec3(1.,.91,.52),flare);
        `);
      };
      return {glow,pulse};
    }
    function cottage(p,x,y,z,s,idx,glow){
      const a=group(p,x,y,z,s);
      a.rotation.y=R(-.55,.58);
      a.scale.x*=idx%3===0?.87:idx%3===1?.963:1.066;
      const front=pick(['#ffcb77','#fff3c9','#ff7546','#ffac32','#38d8c1','#ffd356']);
      const trim=pick(['#116365','#912523','#2c4793','#bb4217']);
      const roof=pick(['#ff3916','#ff5d26','#007f94','#2254a9','#d82232']);
      const H=[1.42,2.46,1.78,1.61,2.22,1.51,1.83][idx%7];
      bar(a,front,0,H*.5,0,1.941,H,1.66,plaster);
      const attic=group(a,0,H,0);
      attic.scale.y=[1.39,.89,1.17,.83,1.14][idx%5];
      polygon(attic,'harbor-gable',front,[[-.955,-.04],[.955,-.04],[0,.673]],1.62,0,0,-.809,worn);
      bar(a,'#8d6159',0,.073,0,2.12,.156,1.918);
      bar(a,ivory,0,H-.031,.852,1.99,.079,.082);
      if(H>2){
        bar(a,trim,0,1.261,.854,2.037,.103,.099);
        bar(a,trim,0,1.749,.851,.068,.92,.084);
      }
      if(idx%3!==1)for(let i=0;i<10;i++)
        bar(a,front,0,(i+.66)*H/10,.834,1.891,.021,.032);
      for(const k of [-1,1]){
        bar(attic,roof,k*.56,.363,0,1.402,.103,2.071,tile).rotation.z=-k*.592;
        bar(attic,trim,k*.56,.32,1.04,1.392,.128,.067).rotation.z=-k*.592;
        bar(attic,ivory,k*.56,.363,1.081,1.386,.043,.044).rotation.z=-k*.592;
        if(idx%2===1)bar(attic,trim,k*.232,.273,.863,.052,.518,.078);
        for(let i=0;i<7;i++)
          bar(attic,trim,k*1.054,-.058,.89-i*.302,.103,.099,.069);
        bar(a,trim,k*.946,H*.49,.835,.079,H,.073);
        bar(a,trim,k*.982,.877,.06,.041,.573,.469);
        bar(a,'#ffda88',k*1.008,.873,.064,.032,.431,.342,glow);
        bar(a,ivory,k*1.028,.87,.068,.032,.473,.039);
        if(H>2){
          bar(a,trim,k*.982,1.755,.06,.041,.573,.469);
          bar(a,'#ffda88',k*1.008,1.755,.064,.032,.431,.342,glow);
          bar(a,ivory,k*1.028,1.755,.068,.032,.473,.039);
          bar(a,trim,k*.989,1.261,0,.067,.101,1.71);
        }
        for(const level of (H>2?[.802,1.694]:[.891])){
          const u=k*.573;
          bar(a,trim,u,level,.867,.423,.547,.085);
          bar(a,idx%4?'#ffcf6c':'#fff6a3',u,level,.916,.303,.416,.03,glow);
          bar(a,ivory,u,level,.944,.043,.449,.032);
          bar(a,ivory,u,level+.049,.945,.342,.044,.034);
          for(const sign of [-1,1]){
            bar(a,trim,u+sign*.274,level,.89,.099,.52,.044);
            for(let j=-2;j<=2;j++)
              bar(a,trim,u+sign*.274,level+j*.081,.916,.094,.043,.012).rotation.x=.45;
          }
          bar(a,ivory,u,level-.294,.942,.579,.077,.163);
          if(idx%2&&level<1){
            bar(a,chestnut,u,level-.223,1,.41,.116,.146);
            twig(a,'grass3','#ffdec4',u,level-.211,1.077,.581,.27,0);
          }
        }
      }
      bar(a,trim,0,.569,.878,.47,.94,.084);
      bar(a,'#e5ad62',0,.739,.928,.29,.34,.028,lit);
      bar(a,trim,0,.725,.951,.336,.038,.031);
      bar(a,ivory,0,.159,1.04,.668,.133,.396);
      if(idx%3===2){
        for(let j=-5;j<=5;j++){
          const c=j%2?ivory:'#c04432';
          bar(a,c,j*.181,1.272,1.127,.182,.065,.56).rotation.x=.357;
          bar(a,c,j*.181,1.133,1.389,.181,.112,.041);
        }
      }else bar(a,roof,0,1.122,.998,.703,.111,.48,tile).rotation.x=.314;
      ball(a,honey,.144,.437,.96,.041);
      if(idx%2){
        bar(attic,trim,0,.239,.874,.29,.317,.104);
        bar(attic,honey,0,.239,.936,.197,.242,.05,glow);
        bar(attic,ivory,0,.239,.98,.027,.25,.045);
      }else{
        cyl(attic,trim,0,.251,.842,.168,.066,1,24).rotation.x=PI/2;
        cyl(attic,honey,0,.251,.883,.105,.046,1,24,glow).rotation.x=PI/2;
        bar(attic,ivory,0,.251,.922,.222,.02,.027);
      }
      if(idx%3!==0){
        const side=idx%2?-.575:.575;
        bar(attic,ivory,side,.581,-.223,.257,.849,.251,worn);
        bar(attic,trim,side,1.012,-.223,.307,.123,.317);
        bar(attic,trim,side,.874,-.223,.273,.044,.27);
      }
      for(let j=0;j<5;j++)bar(a,trim,0,j*.32+.28,-.84,1.903,.05,.062);
    }
    function harbor(){
      for(const [angle,size] of [[.519,1],[-.839,1.09]]){
        const village=group(scene,-50*sin(angle),0,-50*cos(angle),size);
        village.rotation.y=angle;
        const {glow,pulse}=villageLight();
        spot(scene,'海湾渔港',-50*sin(angle),2.21,-50*cos(angle),4.17,()=>{
          pulse.value=clock.value;return '看，渔港的窗灯一盏盏亮起来了。';
        });
        put(village,pearl,'#68804b',0,.24,-1.76,10.82,1.48,4.468,worn);
        for(let i=0;i<47;i++){
          const x=R(-9.9,9.9),z=R(-3.79,1.94);
          if(z<-.55||abs(x)>7.59)woodlandTree(village,x,.57,z-1.43,R(1.46,5.66),0,false);
          stone(village,x,.04,z,R(.56,1.66),R(.59,1.54),R(.91,1.69),i%3===0);
        }
        for(let j=0;j<2;j++){
          let x=-7.56+j*.88;
          for(let i=0;i<6-j;i++){
            const z=j?-1.136:R(1.14,1.59);
            const y=.65+j*.994+R(-.077,.19)+.36*cos(x*.33);
            const s=R(.826,1.11);
            bar(village,'#897780',x,y*.45,z,2.485,y,2.133,worn);
            cottage(village,x,y,z,s,i+j*3+(angle<0?2:0),glow);
            x+=R(2.403,2.73);
          }
        }
        bar(village,'#91584b',0,.581,2.74,15.775,.217,1.179,timber);
        for(let i=-11;i<=11;i++){
          const x=i*.712;
          cyl(village,dark,x,.439,3.224,.063,1.06,1,8);
          cyl(village,ivory,x,.932,3.224,.068,.059,1,8);
          bar(village,'#d0895c',x,.614,3.329,.693,.066,.045);
          if(i<11){
            for(let j=0;j<5;j++){
              const pt=u=>[x+.712*u,.831-.129*sin(u*PI),3.245];
              rod(village,'#f6bb73',pt(j/5),pt((j+1)/5),.017);
            }
          }
          if(i%4===0) {
            cyl(village,dark,x,1.23,3.22,.046,1.4,1,8);
            cyl(village,'#fff1a2',x,1.884,3.22,.138,.306,1,8,lit);
            cyl(village,trimRoof,x,2.099,3.22,.196,.173,.05,8);
          }
          if(abs(i)>9)stone(village,x,.078,R(3.46,4.5),R(.57,.886),R(.34,.87),.934,true);
        }
        for(let j=0;j<51;j++){
          const x=R(-9.8,9.8);
          const f=R(.61,1.57);
          twig(village,'fern',pick(['#a1ad69','#f6cd65','#8ae098']),x,.439,R(2.05,2.626),f,f*.59,0);
        }
        batch(village);
      }
    }
    const trimRoof='#623644';
    // A shared, tapered sweep for each tree. The frame follows the bend,
    // keeping the grain continuous through the lower trunk and each fork.
    function branchWood(p) {
      const xyz=[],uv=[],idx=[],rgb=[];
      function branch(points,r0,r1,steps=8,n=9){
        const line=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
        const frames=line.computeFrenetFrames(steps,false);
        const len=line.getLength(),start=xyz.length/3;
        for(let i=0;i<=steps;i++){
          const t=i/steps,at=line.getPointAt(t);
          const flare=r0>.035?.41*exp(-t*7):.14*exp(-t*12);
          const r=(r0+(r1-r0)*t)*(1+flare);
          for(let j=0;j<=n;j++){
            const a=tau*j/n,groove=sin(5*a+t*2.4)+.57*cos(8*a-4*t);
            const v=at.clone().addScaledVector(frames.normals[i],cos(a)*r*(1+.062*groove))
              .addScaledVector(frames.binormals[i],sin(a)*r*(1+.062*groove));
            xyz.push(v.x,v.y,v.z);
            uv.push(j/n,t*len/(r0*5));
            const c=.91+.12*groove-.28*exp(-t*8);
            rgb.push(c,c,c);
            if(i&&j){
              const k=start+i*(n+1)+j;
              idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
            }
          }
        }
      }
      function finish(){
        const g=new T.BufferGeometry();
        for(const [name,v,num] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])
          g.setAttribute(name,new T.Float32BufferAttribute(v,num));
        g.setIndex(idx);g.computeVertexNormals();
        put(p,g,'#aa6858',0,0,0,1,1,1,trunkMaterial);
      }
      return {branch,finish};
    }
    const trunkMaterial=timber.clone();
    trunkMaterial.map=map('bark','-trunk');trunkMaterial.map.wrapT=T.MirroredRepeatWrapping;
    trunkMaterial.vertexColors=true;
    function floweringTree(x,z,h,ground,flutter){
      if(inClearing(x,z))return;
      roots.plant(x,z,h*.26,.68);
      const p=group(zone(x,z),x,ground-.2,z,h);
      p.rotation.y=Math.atan2(-x,-z);
      p.userData.moving=true;
      const slot={fallback:p,x,z,ground,height:h,gust:0};
      (scene.userData.cherrySlots ||= []).push(slot);
      const bark=(a,b,r,q=.61)=>rod(p,'#8c5047',a,b,r,q,timber);
      const skew=R(-.066,.066),fork=[skew,.315,.012];
      const wood=branchWood(p);
      wood.branch([[0,-.045,0],[.017,.093,.009],[.006,.193,.021],fork,[skew*.66,.435,.016],[.029,.636,.017]],.063,.008,23,21);
      for(let j=0;j<8;j++){
        const t=j*tau/8;
        wood.branch([[.012,.132,.003],[sin(t)*.057,.046,cos(t)*.057],[sin(t)*.157,-.012,cos(t)*.157]],.027,.005,6);
      }
      for(let k=0;k<9;k++){
        const a=k*2.4,l=k<6?R(.26,.417):R(.03,.216);
        const mid=[skew+.38*l*cos(a),R(.415,.52),.51*l*sin(a)];
        const tip=[l*cos(a),k<6?R(.478,.683):R(.719,.848),l*sin(a)];
        const bend=[(mid[0]+tip[0])/2+.025*cos(a),mid[1]+.024,(mid[2]+tip[2])/2];
        const offshoot=[skew*.87,.283+k*.011,.012];
        wood.branch([offshoot,[skew+.19*l*cos(a),.361+.012*k,.21*l*sin(a)],mid,bend,tip],.027,.008,13,11);
        for(let j=0;j<6;j++){
          const b=j*2.4+k;
          const u=tip[0]+R(.044,.175)*cos(b),y=tip[1]+R(.013,.166),v=tip[2]+R(.077,.17)*sin(b);
          if(j<3)wood.branch([tip,[(u+tip[0])/2,y-.027,(v+tip[2])/2],[u,y,v]],.008,.002,4,6);
          else bark(tip,[u,y,v],.005,.22);
          for(let i=0;i<4;i++){
            const color=pick(v>.01?['#ffebcf','#fff5ea','#ffffff','#ffdde2']:['#edb2b4','#ffad9f','#e69da6']);
            const roll=(i-1.5)*.79+R(-.43,.43);
            const size=R(.123,.221);
            twig(p,(j+i)%2?'branch1':'branch0',color,u,y-.034,v,size*1.31,size,
                 R(-.7,.7),roll,R(-.41,.51));
            if(v>0)for(let b=0;b<5;b++){
              const r=R(.009,.019);
              const dist=size*R(.27,.51);
              twig(p,'floret',pick(['#ffcbc7','#fffcef','#ffbabc']),u-sin(roll)*dist+R(-.027,.027),
                   y-.032+cos(roll)*dist+R(-.026,.026),v+.015+R(.003,.033),r,r,R(-.74,.74),R(-PI,PI),R(-.41,.54));
            }
          }
        }
      }
      wood.finish();
      slot.spot=spot(scene,'樱花树',x,ground+h*.65,z,h*.46,()=>{
        slot.gust=1;
        flutter();
        return '风吹过来了，接住一片花瓣。';
      });
    }
    function plant(surface,flutter){
      for(let i=0;i<108;i++){
        const x=R(-29,29),z=R(2.9,29.4);
        if((z<14&&abs(x)<8.65)||(z<6&&abs(x)<16.3)||(z>13&&abs(x)<5))continue;
        if(inClearing(x,z))continue;
        const y=surface(x,z);
        if(y<.3)continue;
        const H=R(3.84,7.65);
        roots.plant(x,z,H*.2,.62);
        woodlandTree(zone(x,z),x,y-.09,z,H,Math.atan2(-x,-z),hypot(x,z)<24);
      }
      for(const [x,z,h] of [[-8.68,-2.55,7.36],[7.86,-2.51,7.45],[-8.1,6.79,6.15],[6.28,10.87,6.27],[-9.65,15.8,7.17],[9.3,15.8,6.12]])
        floweringTree(x,z,h*1.096,surface(x,z),flutter);
      for(let i=0;i<238;i++){
        const x=R(-18,18),z=R(-4,23),y=surface(x,z);
        if(clear(x,z)||y<.4||(z<4&&abs(x)<2.3))continue;
        const h=R(.34,.79);
        twig(zone(x,z),'fern','#eeffd2',x,y,z,h*1.54,h,Math.atan2(-x,-z)+R(-1,1),R(-.18,.18));
      }
      for(let i=0;i<72;i++){
        const z=R(4.24,18.48),x=(i%2?-1:1)*(R(1.29,1.775)+abs(.46*sin(z*.35)));
        const y=surface(x,z);
        if(!inPond(x,z))stone(zone(x,z),x,y-.083,z,R(.153,.457),R(.1,.227),R(.134,.377),i%4===0);
      }
      for(let i=0;i<10;i++){
        const z=4.35+i*.314,x=.28*sin(z)+(i%2?.172:-.172);
        const b=put(zone(x,z),rocks[i%4],['#ddbe95','#eccfa5','#d6b38b'][i%3],
          x,surface(x,z)+.004,z,.44,.05,.162,worn);
        for(const dx of [-.24,0,.24])roots.plant(x+dx,z,.37,.58);
        b.rotation.z=-.008;b.rotation.x=-.16;b.rotation.y=.091*cos(i*2.36);
      }
      for(let i=0;i<91;i++){
        const z=4.091+i*.035+.071*sin(i*4.19),x=.28*sin(z)+(i%2?1:-1)*(.96+.351*sin(i*i*.83)),r=.017+.049*(.5+.5*sin(i*13.44));
        put(zone(x,z),seed,i%3?'#dcb27f':'#a48c79',x,surface(x,z)+.004,z,r,r*.49,r*.785,worn);
      }
      brook(surface);
      for(const a of sectors.values())batch(a);
    }
    const center=z=>1.14*sin((z-8.8)*.224);
    const radius=z=>2.39+1.38*exp(-(((z-12.9)/3.72)**2));
    function inPond(x,z){return z>7.35&&z<20.77&&abs(x-center(z))<radius(z)}
    function inClearing(x,z){
      return scene.userData.exploreSlots?.some(s=>hypot(x-s.x,z-s.z)<s.clearance+.9);
    }
    function clear(x,z){
      return inClearing(x,z)||inPond(x,z)||(z>3.8&&z<9.41&&abs(x-.27*sin(z))<1.41)||
        (z>9.23&&z<12.67&&x>2.59&&x<5.88)||(z>8.79&&z<11.12&&x>-4.6&&x<4.7);
    }
    function bed(x,z,y){
      const t=smooth((z-7.2)*1.81)*smooth((20.83-z)*1.21)*smooth((radius(z)+.61-abs(x-center(z)))/.86);
      const uplift=1.24*exp(-((x+1.4)**2/5+(z-19)**2/7));
      const poolEdge=.48*smooth((z-4.1)*.35)*smooth((13-z)*.31)*(1-smooth((abs(x)-1.95)*.65));
      return (y+poolEdge+uplift)*(1-t)+1.05*t;
    }
    function soil(land){
      const mat=new T.MeshLambertMaterial({map:map('mottling','-soil')});
      const colors=[],v=land.attributes.position;
      const shadows=scene.userData.exploreSlots.filter(s=>s.id==='red-fox'||s.id==='park-bench');
      for(let i=0;i<v.count;i++){
        const x=v.getX(i),z=v.getZ(i);
        const path=z>3.55&&z<8.75?1-smooth((abs(x-.26*sin(z))-.84)/.5):0;
        const edge=z>7.1&&z<21.3?exp(-abs(abs(x-center(z))-radius(z))*.97):0;
        const tone=.36+.28*sin(x*1.2+z*.38)+.18*cos(x*.61-z*1.3)+.07*sin(x*4+z*5);
        const c=new T.Color('#375c43').lerp(new T.Color('#97ae64'),clamp(tone));
        c.lerp(new T.Color('#afad6e'),edge*.72);
        c.lerp(new T.Color('#ead0a1'),path*.87);
        const shade=clamp(.41+.32*cos(x*1.71+z*.85)+.17*sin(z*3.17+x*1.27)+.11*cos(z*6.68+x*4));
        c.multiplyScalar(1-.31*shade*smooth((z+4)*.34));
        for(const s of shadows){
          const dx=x-s.x,dz=z-s.z;
          if(abs(dx)>2||abs(dz)>2)continue;
          const w=s.id==='red-fox'?.57:1.04;
          const u=(dx*cos(s.turn)-dz*sin(s.turn))/w;
          const depth=(dx*sin(s.turn)+dz*cos(s.turn))/(w*.45);
          c.multiplyScalar(1-.56*exp(-u*u-depth*depth));
        }
        colors.push(c.r,c.g,c.b);
      }
      land.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      mat.vertexColors=true;mat.map.repeat.set(22,15);mat.map.wrapS=mat.map.wrapT=T.RepeatWrapping;
      mat.map.anisotropy=8;
      roots.apply(mat);
      scene.userData.lightGarden(mat,{thin:false,cast:false});
      put(scene,land,'#ffffff',0,0,0,1,1,1,mat);
    }
    // The stone course, timber deck and rail share one profile. Spanning the
    // whole stream keeps the ends grounded when viewed through the flowers.
    function blossomBridge(bank,stir,signal){
      const half=4.05,z0=9.91;
      const deck=x=>2.32-.51*(x/half)**2;
      const tilt=x=>Math.atan(-1.02*x/(half*half));
      const copper='#ae4833',gold='#ffbf64',umber='#6b3e38',cedar='#df623d';
      const stoneTints=['#edcfaa','#ddb693','#f1d7b7','#dfbea7','#ebc39d'];
      const slab=new T.BoxGeometry(1,1,1,3,3,3);
      const v=slab.attributes.position,n=slab.attributes.normal;
      for(let i=0;i<v.count;i++){
        const p=new T.Vector3().fromBufferAttribute(v,i).multiplyScalar(2.76).clampScalar(-.55,.55);
        const inside=p.clone().clampScalar(-.46,.46),normal=p.sub(inside).normalize();
        const edge=inside.addScaledVector(normal,.04);
        v.setXYZ(i,edge.x,edge.y,edge.z);
        n.setXYZ(i,normal.x,normal.y,normal.z);
      }
      // A recessed dark bed shows through the joints of the chamfered blocks.
      for(let i=0;i<31;i++){
        const step=2*half/31,x=(i-15)*step,y=deck(x),a=tilt(x),w=step/cos(a);
        const height=.21+.13*(x/half)**4;
        bar(bank,'#795955',x,y-.074-height*.5,z0,w+.009,height-.028,1.025,worn).rotation.z=a;
        put(bank,slab,stoneTints[i%5],x,y-.074-height*.5,z0,w-.005,height,1.083,worn).rotation.z=a;
        for(const s of [-1,1]){
          const dx=s*step*.25,px=x+dx;
          bar(bank,i%3?'#f1b679':'#ec9b62',px,deck(px)-.036,z0,w*.5-.005,.074,1.17,timber).rotation.z=tilt(px);
        }
      }
      const lights=[];
      function lantern(x,y,z){
        cyl(bank,umber,x,y-.169,z,.083,.12,.76,8);
        cyl(bank,gold,x,y-.11,z,.119,.032,1,8);
        cyl(bank,'#ffe5a6',x,y,z,.086,.196,1.12,8,lit);
        for(let i=0;i<4;i++){
          const a=PI*.25+i*PI*.5;
          rod(bank,umber,[x+.088*sin(a),y-.102,z+.088*cos(a)],
            [x+.104*sin(a),y+.104,z+.104*cos(a)],.008);
        }
        cyl(bank,gold,x,y+.104,z,.148,.019,.96,8);
        cyl(bank,'#503c43',x,y+.131,z,.152,.045,.61,8);
        cyl(bank,umber,x,y+.185,z,.094,.067,.23,8);
        ball(bank,gold,x,y+.236,z,.027);
        lights.push(halo(scene,x,y,z-.103,.93,0xffaa46,.33));
      }
      for(const side of [-1,1]){
        const z=z0+side*.537;
        // The dark undersides give the handrail a readable silhouette at dusk.
        for(let j=0;j<40;j++){
          const x=(j-19.5)*half/20,a=tilt(x),y=deck(x);
          const span=half/20/cos(a)+.004;
          for(const [dy,h,d,tint] of [[-.055,.059,.147,umber],[-.023,.017,.152,gold],
            [.058,.041,.062,copper],[.333,.033,.072,umber],[.374,.056,.096,cedar],[.408,.012,.08,gold]]){
            bar(bank,tint,x,y+dy,z,span,h,d).rotation.z=a;
          }
        }
        for(let i=-5;i<=5;i++){
          const x=i*.78,y=deck(x),end=abs(i)===5;
          if(end){
            put(bank,slab,'#d4ad91',x,y-.19,z,.235,.73,.235,worn);
            put(bank,slab,'#f7dbb0',x,y+.151,z,.272,.082,.272,worn);
          }
          bar(bank,copper,x,y+.211,z,end?.136:.072,.505,end?.136:.072);
          for(const d of [.047,.294,.434]){
            const w=(end?.167:.101)+(d>.4?.021:0);
            bar(bank,d>.4?umber:gold,x,y+d,z,w,.031,w);
          }
          if(end)lantern(x,y+.663,z);
          else{
            cyl(bank,gold,x,y+.463,z,.064,.035,.6,8);
            ball(bank,gold,x,y+.503,z,.039,.052,.039);
          }
          if(i===5)continue;
          // Narrow paired stiles and a brass lozenge surround each blossom.
          const panel=group(bank,x+.39,deck(x+.39)+.196,z);
          panel.rotation.z=tilt(x+.39);
          for(const k of [-1,1]){
            bar(panel,cedar,.252*k,0,0,.028,.26,.035);
            for(const l of [-1,1]){
              rod(panel,'#dd9256',[0,k*.124,0],[l*.244,0,0],.011);
              rod(panel,copper,[l*.25,k*.114,0],[l*.34,k*.029,0],.013);
            }
          }
          for(let k=0;k<5;k++){
            const a=k*tau/5;
            ball(panel,'#ffb295',sin(a)*.047,cos(a)*.047,0,.023,.044,.017).rotation.z=-a;
          }
          ball(panel,'#ffe3a0',0,0,side*.015,.024,.024,.016,lit);
          if(side<0)lights.push(halo(scene,x+.39,deck(x+.39)+.196,z-.044,.48,0xffb542,.12));
        }
      }
      const target=spot(scene,'溪上拱桥',0,2.39,9.37,.395,()=>{
        scene.userData.lanternTimes.value.y=clock.value;
        signal.value=clock.value;stir();return '花灯顺着小桥，一盏一盏亮起来了。';
      });
      target.arch=deck;
      target.halfSpan=half;
      ticks.push((t,dt,hover)=>{
        for(const s of lights){
          const age=t-signal.value-(dt===0?0:abs(s.position.x)*.27);
          const pulse=age<0?0:(dt===0?1:smooth(age*5))*(1-smooth((age-.72)/2.65));
          const base=s.scale.x>.6?.42:.097;
          s.material.opacity=base*(1+night.value+.12*sin(t*2.6+s.position.x))+
            (hover===target?.19:0)+pulse*1.34;
        }
      });
    }
    function brook(surface){
      const bank=group(scene);
      const points=[],indices=[],tex=[];
      for(let j=0;j<=148;j++){
        const z=7.4+j*(13.32/148),r=radius(z)*smooth((z-7.32)*2)*smooth((20.88-z)*2);
        for(let k=0;k<=32;k++){
          const f=k/32,x=center(z)+(f*2-1)*r;
          points.push(x,1.365,z);tex.push(f,j/148);
          const i=j*33+k;
          if(j&&k)indices.push(i-34,i-33,i,i-34,i,i-1);
        }
      }
      const plane=new T.BufferGeometry();
      plane.setAttribute('position',new T.Float32BufferAttribute(points,3));
      plane.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
      plane.setIndex(indices);plane.computeVertexNormals();
      const signal={value:-10};
      const water=new T.ShaderMaterial({
        side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
        uniforms:{clock,night,signal,noise:{value:map('swells')}},
        vertexShader:`uniform float clock;varying vec2 uvWater;varying vec3 world;
          void main(){uvWater=uv;world=position;world.y+=.019*sin(position.x*4.1+clock*1.5+position.z*1.24)+.012*sin(position.z*3.9-clock*2.12);gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);}`,
        fragmentShader:`varying vec2 uvWater;varying vec3 world;uniform float clock,night,signal;uniform sampler2D noise;
          void main(){
            vec3 n=texture2D(noise,world.xz*vec2(.15,.41)+vec2(.01*clock,-.021*clock)).rgb;
            vec3 m=texture2D(noise,world.xz*vec2(.42,.94)+n.rb*.072-vec2(.018*clock,.042*clock)).rgb;
            float waves=sin(world.z*8.+n.g*10.-clock*1.4)*.5+.5;
            float reflection=pow(clamp(.6+n.r*.56-m.b*.6,0.,1.),2.);
            vec3 c=mix(vec3(.075,.32,.325),vec3(.39,.792,.716),n.g*.92);
            c=mix(c,vec3(.97,.69,.633),reflection*.53);
            float arch=abs(world.z-10.+.74*(m.r-.5));
            c*=.57+.43*smoothstep(.15,1.55,arch);
            c+=vec3(.38,.31,.21)*exp(-abs(world.x+.87+(n.r-.56)*2.)*1.71)*smoothstep(10.,17.,world.z);
            float shore=1.-smoothstep(.0,.042,min(uvWater.x,1.-uvWater.x));
            c+=vec3(.68,.852,.65)*(pow(waves,20.)*.055+shore*.142);
            float rings=sin(length((world.xz-vec2(-.72,18.9))*vec2(1.,.49))*24.-clock*4.2);
            c+=.08*pow(max(0.,rings),15.)*exp(-length(world.xz-vec2(-.72,18.9))*.18);
            c=mix(c,c*vec3(.4,.38,.8),night*.8);
            float x=abs(world.x+.19*(m.g-.5));
            float age=clock-signal-x*.27;
            float pulse=smoothstep(0.,.19,age)*(1.-smoothstep(.72,3.37,age));
            float streak=exp(-abs(fract(x/.78)-.5)*5.)*exp(-abs(world.z-8.7)*1.48);
            c+=vec3(.98,.42,.08)*streak*(.14+.22*night+pulse)*(.41+.88*waves);
            gl_FragColor=vec4(c,.63+.16*reflection);
          }`
      });
      const pond=new T.Mesh(plane,water);
      pond.renderOrder=-1;
      scene.add(pond);
      for(let i=0;i<96;i++){
        const z=7.6+(i/96)*13.03,k=i%2?-1:1;
        const x=center(z)+k*radius(z)*R(.98,1.19);
        const y=surface(x,z);
        stone(bank,x,y-.084,z,R(.21,.64),R(.19,.51),R(.24,.573),i%4===0&&y>1.38);
        if(i%3===0&&y>1.38)twig(bank,'fern','#faf3bc',x,y-.04,z,.69,.43,Math.atan2(-x,-z));
      }
      let flicker=0;
      for(const k of [-1,1])stone(bank,k*4.03,1.41,9.9,.82,.53,.74,true);
      blossomBridge(bank,()=>{flicker=1},signal);
      // Trees frame a gap through which the mountain stream can be seen.
      for(let i=0;i<33;i++){
        const side=i%2?1:-1,x=side*R(3.4,13),z=R(22,30),h=R(3.2,6.4);
        if(inClearing(x,z))continue;
        woodlandTree(bank,x,surface(x,z),z,h,Math.atan2(-x,-z),false);
      }
      const fish=[];
      for(let i=0;i<7;i++){
        const p=group(scene);
        ball(p,pick(['#fff4d4','#f4a46c','#ffb06d']),0,0,0,.081,.026,.257);
        ball(p,i%2?'#ec724e':'#f6b35d',.021,.017,-.076,.059,.016,.084);
        polygon(p,'koi-fin','#e9b577',[[-.117,0],[.117,0],[0,.148]],.008,0,0,-.076).rotation.x=PI/2;
        const f=group(p,0,0,.205);
        f.userData.moving=true;
        polygon(f,'koi-tail','#e5915e',[[-.105,.139],[.105,.139],[0,0]],.008).rotation.x=PI/2;
        batch(p);fish.push({p,f,a:R(0,tau),speed:R(.17,.35),z:11.6+i*.54});
      }
      scene.userData.pondFish=fish;
      for(let i=0;i<26;i++){
        const z=R(11.26,17.74),x=center(z)+R(-1,1)*radius(z)*.83;
        if(abs(x)<.84&&z<13.24)continue;
        const g=group(bank,x,1.397,z,R(.14,.29));
        polygon(g,'lily','#749a62',Array.from({length:28},(_,j)=>{
          const a=.23+j*tau/30;return [cos(a),sin(a)*.79];
        }),.039).rotation.x=-PI/2;
        if(i%5===0)for(let j=0;j<7;j++){
          const a=j*tau/7;
          put(g,pearl,'#ffd9d3',sin(a)*.165,.083,cos(a)*.165,.16,.09,.29).rotation.y=a;
        }
      }
      const motePositions=new Float32Array(84*3);
      const moteGeo=new T.BufferGeometry();
      moteGeo.setAttribute('position',new T.BufferAttribute(motePositions,3));
      const moteMaterial=new T.PointsMaterial({color:0xffcd67,size:.076,map:map('floret'),transparent:true,opacity:.68,depthWrite:false,blending:T.AdditiveBlending});
      scene.add(new T.Points(moteGeo,moteMaterial));
      spot(scene,'林间溪潭',-.34,1.39,11.2,.66,()=>{flicker=1;return '水面上，小鱼游过一圈又一圈。'});
      ticks.push((t,dt)=>{
        flicker=max(0,flicker-dt*.19);
        for(let i=0;i<84;i++){
          const a=t*.19+i*2.4;
          const j=i*3;
          motePositions[j]=cos(a)*(.6+i%9*.47);
          motePositions[j+1]=1.72+1.65*(.5+.5*sin(t*.41+i));
          motePositions[j+2]=7.5+i*.137+sin(a)*.19;
        }
        moteGeo.attributes.position.needsUpdate=true;moteMaterial.size=.066+.052*flicker;
        for(const f of fish){
          const a=f.a+t*f.speed,r=1.26+.37*sin(a*.61);
          f.p.position.set(center(f.z)+r*cos(a),1.381,f.z+sin(a)*1.6);
          f.p.rotation.y=PI-a;f.f.rotation.y=.38*sin(t*5+f.a);
        }
      });
      batch(bank);
    }
    return {promontory,harbor,bed,clear,soil,plant,rig};
  };
})();
