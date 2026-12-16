// A continuous coastal panorama. The viewer stands on the first planks;
// sky directions, water reflections and all the landmarks live in world space.
(() => {
  const T=window.THREE;
  if(!T)return;
  const {sin,cos,PI,min,max,sqrt,abs}=Math, tau=PI*2;
  const {group,put,ball,box,bar,cyl,belt,rod,polygon,star,batch,seed,pearl,block,rect,clay,gloss,luminous}=window.qingyuClay;
  const V=(...v)=>new T.Vector3(...v);
  const vertex=`
    varying vec3 place;
    void main(){
      place=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(place,1.);
    }`;
  // Maps store cloud coverage, silver lining and high wisps separately.
  const skyCode=`
    uniform sampler2D clouds;
    uniform float clock,night,dusk,flying;
    varying vec3 place;
    float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
    void main(){
      vec3 d=normalize(place-cameraPosition);
      float y=max(0.,d.y);
      vec2 uv=vec2(atan(d.x,-d.z)*.15915494+.5,asin(y)*.63661977);
      float wind=.0035*sin(clock*.087)+.00027*clock;
      vec3 m=textureLod(clouds,vec2(uv.x+wind,uv.y),.46).rgb;
      vec3 light=normalize(vec3(.012,.164-.108*dusk+.073*night,-1.));
      float r=distance(d,light),gold=exp(-r*r*4.);
      vec3 daySky=mix(vec3(.965,.972,.948),vec3(.406,.74,.945),smoothstep(.018,.52,y));
      daySky=mix(daySky,vec3(.117,.377,.76),smoothstep(.5,.99,y));
      daySky+=gold*vec3(.085,.048,.009);
      vec3 sunset=mix(vec3(1.,.711,.465),vec3(.864,.406,.444),smoothstep(.005,.28,y));
      sunset=mix(sunset,vec3(.282,.252,.537),smoothstep(.21,.645,y));
      sunset=mix(sunset,vec3(.131,.145,.342),smoothstep(.64,.98,y));
      sunset+=vec3(.42,.241,.041)*gold;
      vec3 stars=mix(vec3(.245,.358,.58),vec3(.045,.095,.258),smoothstep(-.02,.384,y));
      stars=mix(stars,vec3(.015,.028,.102),smoothstep(.35,.94,y));
      vec3 c=mix(mix(daySky,sunset,dusk),stars,night);
      c+=m.b*(.102-.065*night)*(1.-y);
      vec2 grid=uv*vec2(368.,112.);
      float hh=hash(floor(grid));vec2 star=fract(grid)-.5;
      float dots=1.-smoothstep(.02,.092+hh*.08,length(star));
      float flare=exp(-abs(star.x*star.y)*630.)*(1.-smoothstep(.02,.44,length(star)));
      c+=vec3(.86,.94,1.)*step(.865,hh)*(dots+.65*flare)*(.77+.23*sin(clock*1.34+hh*871.))*smoothstep(.01,.27,y)*(night+.112*dusk);
      float phi=uv.x*6.283185;
      float veil=y-.49-.082*sin(4.*phi+.11*clock)-.039*cos(phi*9.-clock*.071);
      c+=mix(vec3(.03,.46,.46),vec3(.32,.21,.58),.5+.5*sin(6.*phi))*.48*night*
        exp(-abs(veil)*9.)*smoothstep(-.048,.018,veil)*(.83+.08*sin(phi*42.+clock*.18));
      vec3 cloud=mix(vec3(.688,.785,.886),vec3(1.,.996,.96),smoothstep(.04,.946,m.g));
      cloud=mix(cloud,mix(vec3(.467,.259,.447),vec3(1.,.695,.398),m.g)+gold*vec3(.306,.086,.045),dusk);
      cloud=mix(cloud,mix(vec3(.076,.116,.267),vec3(.309,.456,.748),m.g),night);
      c=mix(c,cloud,m.r*(1.-smoothstep(.84,.993,y))*.91);
      vec3 warmth=mix(mix(vec3(1.,.774,.35),vec3(1.,.615,.207),dusk),vec3(.47,.711,1.),night);
      c+=warmth*(.12*exp(-r*3.)+.39*exp(-r*14.)+.54*exp(-r*36.));
      float radius=.031+.012*dusk+.003*night;
      vec3 body=mix(vec3(1.,1.,.864),vec3(1.,.984,.813),dusk);
      float crater=hash(floor(d.xy*310.));
      body=mix(body,vec3(.879,.94,1.)+crater*.06,night);
      c=mix(c,body,1.-smoothstep(radius,radius+.0018,r));
      gl_FragColor=vec4(c,1.);


    }`;
  window.createCoast=function(invalidate){
    const scene=new T.Scene(),terrain=group(scene),ticks=[],spots=[],islands=[];
    let key=73418;
    const rnd=()=> (key=Math.imul(key,1664525)+1013904223>>>0)/4294967296;
    const random=(a,b)=>a+(b-a)*rnd();
    const choose=a=>a[Math.floor(rnd()*a.length)];
    const loader=new T.TextureLoader();
    const urls=window.qingyuMaps;
    const textures=new Map();
    function map(id,variant=''){
      const key=id+variant;
      if(textures.has(key))return textures.get(key);
      const tex=loader.load(urls[id],invalidate);
      if(id==='sky'||id==='swells')tex.wrapS=T.RepeatWrapping;
      else tex.colorSpace=T.SRGBColorSpace;
      if(id==='swells')tex.wrapT=T.RepeatWrapping;
      textures.set(key,tex);return tex;
    }
    const clock={value:0},night={value:0},dusk={value:0},flying={value:0},ripple={value:V(0,0,-50)};
    const sky=new T.Mesh(new T.SphereGeometry(315,48,32),new T.ShaderMaterial({
      vertexShader:vertex,fragmentShader:skyCode,uniforms:{clouds:{value:map('sky')},clock,night,dusk,flying},
      side:T.BackSide,depthWrite:false}));
    sky.renderOrder=-3;
    scene.add(sky);window.buildTide(scene,clock,night,ripple,dusk);
    scene.fog=new T.FogExp2(0xc4dfe8,.0103);
    const sun=new T.DirectionalLight(0xffe1ad,1.87);
    sun.position.set(15,23,-8);
    sun.target.position.set(0,0,14);
    scene.add(sun.target);
    sun.castShadow=true;
    const shadow=sun.shadow;
    const quality=matchMedia("(pointer:coarse)").matches?2048:3072;shadow.mapSize.set(quality,quality);
    Object.assign(shadow.camera,{left:-32,right:32,top:31,bottom:-29,near:.2,far:85});
    shadow.camera.updateProjectionMatrix();
    shadow.bias=-.00014;shadow.normalBias=.019;
    shadow.autoUpdate=false;
    scene.userData.refreshSun=()=>{
      scene.traverse(o=>{
        if(!o.isMesh||!o.material?.isMaterial||o.material.transparent||o.material.isShaderMaterial||o.material.isMeshBasicMaterial)return;
        o.receiveShadow=true;
        o.castShadow=o.material.userData.sunCaster??!o.material.alphaTest;
      });
      shadow.needsUpdate=true;
    };
    const light=new T.HemisphereLight(0xfff6ef,0xb4cedb,1.54);
    const fill=new T.DirectionalLight(0xe0eaff,.68);fill.position.set(-5,5,7);
    scene.add(light,sun,fill);
    const lanterns=scene.userData.lanternTimes={value:new T.Vector2(-20,-20)};
    const lightGarden=scene.userData.lightGarden=window.qingyuGarden.lightGarden(clock,night,map('swells'),lanterns,dusk);
    const cream='#fff3d3',gold='#ffb858',umber='#713541',cedar='#986d4d',ink='#443049',jade='#286766';
    const matte=new T.MeshLambertMaterial({side:T.DoubleSide});
    const worn=new T.MeshLambertMaterial({map:map('mottling')});
    const timber=new T.MeshStandardMaterial({map:map('bark'),bumpMap:map('bark'),bumpScale:.008,roughness:.87});
    const lit=new T.MeshBasicMaterial({fog:false});
    const plank=new T.MeshStandardMaterial({map:map('cedar'),bumpMap:map('cedar'),bumpScale:.006,roughness:.69});plank.map.anisotropy=4;
    // Bake the contact shadows analytically instead of redrawing a shadow map
    // for all the wildflowers on every frame. Lamps pulse independently.
    plank.onBeforeCompile=s=>{
      s.uniforms.tide=clock;s.uniforms.dusk=night;
      s.vertexShader='varying vec3 wood;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        wood=(instanceMatrix*vec4(position,1.)).xyz;
      `);
      s.fragmentShader='varying vec3 wood; uniform float tide,dusk;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 xy=wood.xz;
        float span=mod(xy.y-1.275+1.014,2.028)-1.014;
        float base=distance(vec2(1.73,0.),vec2(abs(xy.x),span));
        float sunshade=abs(mod(xy.y+xy.x*.19-1.275+1.014,2.028)-1.014);
        float edge=abs(xy.x);
        float shade=.58*exp(-base*4.)+.26*pow(edge/1.92,4.);
        shade+=.192*(1.-smoothstep(.068,.168,sunshade))*smoothstep(.07,1.91,edge);
        diffuseColor.rgb*=vec3(.85,.98,1.12)*(1.-shade);
        float spacing=mod(xy.y-1.275+2.028,4.056)-2.028;
        float glow=exp(-length(vec2(1.57-edge,spacing))*1.86);
        diffuseColor.rgb+=glow*(.18+dusk*1.36)*vec3(1.,.45,.045)*(.89+.11*sin(tide*3.+wood.z));
        diffuseColor.rgb+=.087*vec3(1.,.65,.3)*exp(-abs(xy.x)*1.36)*smoothstep(.0,12.,-wood.z);
      `);
    };
    // Euler-independent hit targets for small details, moving with their parents.
    function spot(p,label,x,y,z,r,action){
      const o=group(p,x,y,z);
      const def={o,label,r,action};spots.push(def);return def;
    }
    const haloCanvas=document.createElement('canvas');
    haloCanvas.width=haloCanvas.height=128;
    const c=haloCanvas.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
    for(const [at,v] of [[0,1],[.12,.74],[.28,.3],[.62,.076],[1,0]])g.addColorStop(at,`rgba(255,255,255,${v})`);
    c.fillStyle=g;c.fillRect(0,0,128,128);
    const glowTexture=new T.CanvasTexture(haloCanvas);
    function halo(p,x,y,z,r,tint=0xffb748,opacity=.67){
      const s=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color:tint,opacity,transparent:true,
        blending:T.AdditiveBlending,depthWrite:false,fog:false}));
      s.position.set(x,y,z);s.scale.set(r,r,1);p.add(s);return s;
    }
    // Planks use individual tones, end caps, pairs of recessed nail heads and a
    // curved, beaded garland. The perspective is generated by the camera itself.
    for(let j=0;j<61;j++){
      const z=4-j*.319;
      const w=3.79+random(-.03,.03);
      const b=put(terrain,rect,choose(['#c5d0d8','#d4e2ed','#d5deed','#d9e1ea']),0,.917,z,w,.166,.314,plank);
      if(rnd()>.5)b.rotation.y=PI;
      for(const k of [-1,1]){
        put(terrain,seed,umber,k*1.523,1.001,z,.016,.004,.016);
        put(terrain,seed,'#f4b777',k*1.518,1.004,z-.004,.01,.003,.008);
      }
    }
    const lamps=[];
    function lantern(x,y,z,s){
      const p=group(terrain,x,y,z,s);
      cyl(p,ink,0,.018,0,.138,.076,.915,8);
      cyl(p,'#fff5a9',0,.211,0,.086,.317,1.24,8,lit);
      for(let i=0;i<4;i++){
        const a=i*PI/2+.785;
        rod(p,umber,[.101*cos(a),.045,.101*sin(a)],[.131*cos(a),.356,.131*sin(a)],.011);
      }
      cyl(p,umber,0,.376,0,.169,.053,1,8);
      cyl(p,'#ab431e',0,.452,0,.194,.138,.133,8);
      ball(p,gold,0,.535,0,.033);
      for(let k=0;k<8;k++){
        const a=k*PI/4;
        rod(p,'#f9aa49',[.187*sin(a),.39,.187*cos(a)],[.02*sin(a),.521,.02*cos(a)],.006);
      }
      for(const y of [.073,.325,.402])cyl(p,'#c77937',0,y,0,y>.36?.185:y>.1?.114:.094,.013,1,8);
      for(const k of [-1,1])rod(p,'#a96532',[k*.079,.056,.044],[-k*.079,.351,.093],.004);
      
      const flame=halo(scene,x,y+.22*s,z+.13*s,1.44*s);
      lamps.push(flame);
      let flare=0;
      const target=spot(scene,'栈道提灯',x,y+.24*s,z,.315*s,()=>{
        lanterns.value.x=clock.value;
        flare=1;return '灯火沿着栈道，一盏盏亮起来了。';
      });
      ticks.push((t,dt,over)=>{
        flare=max(0,flare-dt*.34);
        flame.material.opacity=.37+.073*sin(t*3.4+z)+.45*night.value+.28*dusk.value;
        flame.scale.setScalar(s*(1.32+flare*1.75+(target===over?.59:0)));
        if(flare>0)lamps.forEach((l,i)=>{l.material.opacity+=max(0,1-abs((1-flare)*10-i))*.83});
      });
    }
    for(const k of [-1,1]){
      const x=k*1.73;
      for(let j=0;j<9;j++){
        const z=1.275-j*2.028;
        cyl(terrain,'#a2846d',x,.997,z,.112,2.17,1,24,timber);
        cyl(terrain,'#e69d5f',x,2.081,z,.115,.042,1,14);
        cyl(terrain,umber,x,1.068,z,.126,.136,1,14);
        for(const y of [1.13,1.731,1.89,2.05])cyl(terrain,'#b49470',x,y,z,.119,.019,1,24);
        if(j%2){
          cyl(terrain,'#884835',x,2.108,z,.131,.033,1,16);
          cyl(terrain,'#e69548',x,2.134,z,.135,.036,.72,16);
          cyl(terrain,'#773c2b',x,2.161,z,.101,.022,1,16);
          ball(terrain,gold,x,2.202,z,.047,.057,.047);
        }
        for(let i=0;i<4;i++)belt(terrain,i%2?'#a88256':'#dfc294',x,1.764+.032*i,z,.116,.018);
        if(j%2===0)lantern(x,2.116,z,.971);
        if(j===8)break;
        const path=(p,h)=>[x,h-.257*sin(PI*p),z-2.028*p];
        for(const h of [1.415,1.82])for(let i=0;i<14;i++){
          if(j===0)rod(terrain,h<1.5?cedar:'#876649',path(i/14,h),path((i+1)/14,h),.021);
          if(i%3===1&&h>1.5){
            const [u,v,w]=path(i/14,h);
            ball(terrain,'#fff6a5',u,v-.046,w,.032,.056,.032,lit);
          }
        }
      }
    }
    const roots=window.qingyuGarden.contactMap();
    const grove=window.coastalGarden({scene,clock,night,random,choose,map,spot,ticks,lit,halo,worn,timber,roots});
    // Each range has a seaward slope and a crest. The illumination map was
    // baked from the same height field, including the ridges' cast shadows.
    function range([cols,rows,inner,outer,packed],layer){
      const heights=new DataView(Uint8Array.from(atob(packed),c=>c.charCodeAt(0)).buffer);
      const height=(i,j)=>heights.getUint16(2*(j*cols+(i%cols)),true)/512-20;
      const mat=new T.MeshBasicMaterial({map:map('range'+layer),side:T.DoubleSide,fog:false});
      mat.map.anisotropy=4;
      mat.onBeforeCompile=s=>{
        Object.assign(s.uniforms,{clock,night,dusk,cloudMap:{value:map('sky')}});
        s.vertexShader='varying vec3 mountain;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          mountain=position;`);
        s.fragmentShader='uniform float clock,night,dusk; uniform sampler2D cloudMap; varying vec3 mountain;\n'+s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float y=mountain.y/length(mountain.xz);
          vec2 uv=vec2(vMapUv.x+.00071*clock,y*.91+.27);
          float wisp=texture2D(cloudMap,uv).r;
          float fog=(.04+.18*wisp)*(1.-smoothstep(.005,.134,y));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.54,.806,.926),fog+.11*(1.-night));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.81,.356,.318)+vec3(.072,.017,.054),dusk);
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.044,.073,.18)+vec3(.003,.009,.032),night);
        `);
      };
      // Small sectors cull the invisible slopes on the other side of the bay.
      const span=cols/16;
      for(let start=0;start<cols;start+=span){
        const pos=[],uv=[],indices=[];
        for(let j=0;j<=rows;j++){
          const r=inner+(outer-inner)*j/rows;
          for(let i=start;i<=start+span;i++){
            const a=tau*i/cols,x=r*sin(a),z=-r*cos(a),h=height(i,j);
            const k=pos.length/3;
            pos.push(x,h,z);uv.push(i/cols,j/rows);
            if(i>start&&j)indices.push(k-span-2,k-1,k,k,k-span-1,k-span-2);
          }
        }
        const geom=new T.BufferGeometry();
        geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(indices);
        scene.add(new T.Mesh(geom,mat));
      }
    }
    window.coastalHeights.forEach(range);
    // Keep the harbour and garden layout independent of the distant terrain.
    key=3408222802;
    // Lighthouse, copper roof, observation gallery and a rotating beam of light.
    function lighthouse(){
      const p=group(terrain,19.4,0,-36.5);
      grove.promontory(p);
      const tower=group(p); tower.userData.moving=true;
      const slot=scene.userData.lighthouseSlot={fallback:tower,x:19.4,z:-36.5,ground:0,lensY:11.286};
      { const p=tower;
      for(let i=0;i<7;i++){
        const r=1.283-i*.073;
        cyl(p,i%2?'#ce4830':cream,0,2.59+i*1.165,0,r,1.17,(r-.073)/r,48,worn);
        for(const k of [-1,1]){
          const a=group(p,0,2.601+i*1.165,0);
          a.rotation.y=k*.835;
          bar(a,umber,0,0,r-.018,.318,.54,.103);
          bar(a,'#ffe588',0,0,r+.036,.212,.402,.026,lit);
          bar(a,cream,0,-.283,r+.055,.426,.077,.215);
          bar(a,cedar,0,0,r+.064,.026,.422,.042);
          bar(a,cedar,0,.034,r+.07,.241,.033,.016);
          bar(a,cream,0,.296,r+.028,.38,.052,.117);
        }
      }
      for(let k=0;k<12;k++){
        const a=k*PI/6;
        rod(p,umber,[.709*sin(a),10.307,.709*cos(a)],[.709*sin(a),11.848,.709*cos(a)],.041);
        rod(p,'#ff9a55',[1.071*sin(a),11.746,1.071*cos(a)],[.027*sin(a),12.795,.027*cos(a)],.027);
        rod(p,umber,[.736*sin(a),9.62,.736*cos(a)],[1.085*sin(a),10.141,1.085*cos(a)],.044);
      }
      for(const y of [10.413,10.98,11.575,11.719])cyl(p,umber,0,y,0,y>11.7?1.14:.731,.062,1,36);
      cyl(p,umber,0,12.992,0,.032,.86);
      polygon(p,'windflag','#e84a23',[[0,13.418],[-.685,13.327],[0,13.103]],.018);
      cyl(p,umber,0,10.225,0,1.134,.222);
      belt(p,umber,0,10.806,0,1.043,.049);
      for(let j=0;j<16;j++){
        const a=j*tau/16;rod(p,ink,[1.032*sin(a),10.287,1.032*cos(a)],[1.032*sin(a),10.821,1.032*cos(a)],.034);
      }
      cyl(p,'#ffeb87',0,11.034,0,.69,1.59,1,16,lit);
      cyl(p,'#a73829',0,12.225,0,1.104,1.036,.035,16);
      ball(p,gold,0,12.802,0,.142);
      }
      // The halo sits just beyond the lantern glass, on the line to the viewer.
      const lamp=halo(scene,18.92,slot.lensY-.21,-35.6,5.3,0xffae42);
      const flare=halo(scene,18.92,slot.lensY-.21,-35.6,2.2,0xffeda0);
      const beam=new T.Mesh(new T.PlaneGeometry(1,1,1,1),new T.ShaderMaterial({
        uniforms:{strength:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
        blending:T.AdditiveBlending,forceSinglePass:true,
        vertexShader:`varying vec2 v;
          void main(){
            v=uv;
            vec3 p=vec3(uv.x*17.,(uv.y-.5)*(.78+6.*uv.x),0.);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,
        fragmentShader:`uniform float strength; varying vec2 v;
          void main(){
            float soft=1.-smoothstep(.0,1.,abs(v.y-.5)*2.);
            float dust=pow(1.-v.x,1.6)*(.83*soft+.17*pow(soft,8.));
            gl_FragColor=vec4(1.,.84,.5,strength*dust);
          }`
      }));
      beam.geometry.boundingSphere=new T.Sphere(V(8.5,0,0),9.3);
      beam.position.set(slot.x,slot.lensY,slot.z);
      scene.add(beam);
      let beacon=0;
      const s=spot(scene,'灯塔',slot.x,7.15,slot.z,2.04,()=>{
        beacon=beacon>.08?0:1;
        return beacon?'灯塔亮了，光正扫过海面。':'灯塔回到了柔光。';
      });
      s.halfHeight=3.92;
      ticks.push((t,dt,hover)=>{
        beacon=max(0,beacon-dt*.108);
        const power=min(1,beacon*4),angle=t*.57+.43;
        const pulse=(.5+.5*cos(angle))**12;
        const light=.25+.51*night.value+.28*dusk.value+.42*pulse+.83*power+(hover===s?.31:0);
        lamp.material.opacity=.31+light*.51;
        lamp.scale.setScalar(3.6+light*4.1);
        flare.material.opacity=.2+light*.63;
        flare.scale.set(1.13+light*1.92,.85+light*.88,1);
        beam.rotation.set(0,-.49+PI/2+angle,-.055,'YXZ');
        beam.material.uniforms.strength.value=(.12+.25*night.value+.58*power+(hover===s?.18:0))*abs(sin(angle));
        slot.illuminate?.(light,angle);
      });
    }
    lighthouse();
    grove.harbor();
    // Meadow rising behind the viewer, with a break for the water and pier.
    function surface(x,z){
      const shore=z+5.253+.973*sin(x*.319)+.69*cos(x*.67);
      const hill=.94+.188*sin(x*1.56+z*.574)+.19*cos(z*1.084)+.083*sin(x*3.21+z*.63);
      const level=.964+(hill-.91)*min(1,max(0,(abs(x)-1.96)*.81))+.446*min(1,max(0,(abs(x)-1.92)*1.17));
      const bank=level+min(0,shore)*.974+max(0,z-5)*.062+min(1,max(0,(abs(x)-3)*.22))*(.38+.381*sin(x*.41-z*.59));
      let y=grove.bed(x,z,bank);
      for(const s of scene.userData.exploreSlots||[]){
        const d=Math.hypot(x-s.x,z-s.z),r=s.clearance;
        const t=min(1,max(0,(r+.7-d)/1.05));
        y+=(s.ground-y)*t*t*(3-2*t);
      }
      return y;
    }
    scene.userData.twilight=night;scene.userData.sunset=dusk;
    scene.userData.heightAt=surface;
    // Reserve clearings before planting, then activate each landmark only after
    // its local asset has loaded. A missing file leaves the existing garden.
    const places=[
      ['ferris-wheel','星光摩天轮',-3.7,28.4,13.8,6.7,.22],
      ['carousel','林间旋转木马',14,9,5.6,4.8,.24],
      ['windmill','山坡风车',-13.5,-1.5,8.6,4.5,1.46],
      ['park-bench','花间长椅',-3.15,5.3,1.02,1.5,.65],
      ['red-fox','林间小狐狸',2.7,6.5,.79,.9,-.4]
    ];
    scene.userData.exploreSlots=places.map(([id,label,x,z,height,clearance,turn])=>{
      const slot={id,x,z,height,clearance,turn,ground:surface(x,z),bright:false,curious:0};
      slot.spot=spot(scene,label,x,slot.ground+height*.49,z,height*.38,()=>slot.onTap?.());
      slot.spot.enabled=false;
      if(id==='ferris-wheel'||id==='windmill')slot.spot.halfHeight=height*.15;
      return slot;
    });
    const land=new T.PlaneGeometry(68,45,276,184);land.rotateX(-PI/2);
    const attr=land.attributes.position;
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),z=attr.getZ(i)+11;
      attr.setXYZ(i,x,surface(x,z),z);
    }
    land.computeVertexNormals();
    grove.soil(land);
    const plane=new T.PlaneGeometry(1,1);plane.translate(0,.5,0);
    function botany(id,bend){
      const mat=new T.MeshLambertMaterial({map:map(id),alphaTest:.4,alphaToCoverage:true,side:T.DoubleSide});
      mat.onBeforeCompile=s=>{
        s.uniforms.coastClock=clock;
        s.vertexShader='uniform float coastClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          vec3 transformed=position;
          vec2 at=instanceMatrix[3].xz;
          float breeze=sin(coastClock*1.43+at.x*.85-at.y*.76)+.36*sin(coastClock*2.383+at.y);
          transformed.x+=breeze*uv.y*uv.y*${bend};
        `);
      };
      mat.customProgramCacheKey=()=>id;
      mat.map.anisotropy=4;
      return lightGarden(mat,{cast:false});
    }
    const flowers=[0,1,2,3].map(i=>botany('grass'+i,.096));
    const grassPatches=new Map();
    function patch(x,z){
      // Keep the culling bounds narrow even when looking down at full zoom.
      const r=x*x+z*z;
      const id=r<196?`bed${Math.floor(Math.atan2(z,x)*5)}_${r<13?0:r<40?1:r<85?2:3}`:
        `${Math.floor(x/6)}_${Math.floor(z/6)}`;
      if(!grassPatches.has(id))grassPatches.set(id,group(scene));
      return grassPatches.get(id);
    }
    const plantFlowers=window.qingyuGarden.flowerBed(lightGarden,clock,patch,surface,roots);
    for(let i=0;i<4780;i++){
      const near=i<2160;
      const x=(near?random(1.87,7.21):random(1.14,22))*(i%2?1:-1);
      const z=near?random(-5.34,4):random(-5.27,19);
      const y=surface(x,z);
      if(y<.43||(z<4&&abs(x)<1.92)||grove.clear(x,z))continue;
      const h=(near?random(.28,.69):random(.4,1.09))*(.86+.18*sin(2.36*x+z))*(z>0&&z<4&&abs(x)<3?.71:1);
      const idx=choose([0,0,0,0,0,1,1,2,3]);
      const tint=choose(['#fff8ff','#edecff','#ffd9ed']),yaw=Math.atan2(-x,-z)+random(-.66,.66);
      if(x*x+z*z<14*14){
        if(idx&&Math.sin(z*3.2+x*.67)+Math.cos(x*3.3-z)>-.88)plantFlowers(x,z,h*(.72+.15*Math.sin(x*16.3+z*7.3)),idx-1,yaw);
        continue;
      }
      put(patch(x,z),plane,tint,x,y-.103,z,h*.84,h*.79,h,flowers[idx]).rotation.y=yaw;
    }
    for(const p of grassPatches.values())batch(p);
    // Tufts follow the contour of the path. The base stays rooted in the soil
    // while the tip follows two travelling wind waves in world coordinates.
    function meadow(){
      const clumps=new Map();
      const palette=['#80b85f','#98c171','#55976a','#bfd67e','#5d9e75'];
      for(let i=0;i<14300;i++){
        const z=random(-5.32,9),x=random(.87,7.5)*(i%2?1:-1);
        if(z<4.34&&abs(x)<2.07||z>=3.9&&abs(x-.26*sin(z))<1.06||z>7.28&&abs(x)<3.6)continue;
        const y=surface(x,z);if(y<.4||scene.userData.exploreSlots.some(s=>Math.hypot(x-s.x,z-s.z)<s.clearance*.82))continue;
        const key=Math.floor(x/3)+10*Math.floor(z/3);
        if(!clumps.has(key))clumps.set(key,{pos:[],col:[],weight:[],indices:[]});
        const {pos,col,weight,indices}=clumps.get(key);
        const tall=(.65+.26*sin(x*4+z)+.13*cos(z*5))*min(1,abs(x)*.6);
        roots.plant(x,z,.103+.103*tall,.47);
        const tip=new T.Color(choose(palette));
        for(let k=0;k<5;k++){
          const a=random(0,tau),dx=sin(a),dz=cos(a),w=random(.004,.0125),h=random(.128,.426)*tall;
          const lean=h*random(.22,.93),base=pos.length/3;
          const root=.032+.049*sin(a*3.27)**2;
          if(abs(x)<1.91+root+1.4*lean+.26*h&&z<4.16+root+1.4*lean)continue;
          const ground=surface(x+dx*root,z+dz*root);
          for(let row=0;row<4;row++){
            const v=row*.25,width=w*(1-v**1.85);
            for(let u=-1;u<=1;u++){
              const offset=root+v*v*lean+width*(1-u*u)*.44;
              const side=u*width+.34*sin(a*5)*lean*v*v;
              pos.push(x+dx*offset+side*dz,ground-.026+h*(v-.13*v*v),z+dz*offset-side*dx);
              const shade=(.075+.87*v)*(.95+.19*(1-u*u)+.086*u);
              col.push(tip.r*shade,tip.g*shade,tip.b*shade);
              weight.push(v*v*h);
              const t=base+3*row+u+1;
              if(row&&u>-1)indices.push(t-4,t-3,t,t-4,t,t-1);
            }
          }
          const twist=.34*sin(a*5)*lean;
          pos.push(x+dx*(root+lean)+twist*dz,ground-.026+h*.87,z+dz*(root+lean)-twist*dx);
          col.push(tip.r*1.21,tip.g*1.07,tip.b*.89);
          weight.push(h);
          indices.push(base+9,base+10,base+12,base+10,base+11,base+12);
        }
      }
      const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
      mat.onBeforeCompile=s=>{
        s.uniforms.time=clock;
        s.vertexShader='attribute float bend;uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          transformed.x+=bend*(.18*sin(position.z*1.7+position.x*2.2-time*1.6)+.08*sin(position.x*5.+time*3.));`);
      };
      lightGarden(mat,{cast:false});
      for(const {pos,col,weight,indices} of clumps.values()){
        const g=new T.BufferGeometry();g.setIndex(indices);
        for(const [name,data,n] of [['position',pos,3],['color',col,3],['bend',weight,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
        g.computeVertexNormals();
        const grass=new T.Mesh(g,mat);
        grass.name='meadow-grass';
        scene.add(grass);
      }
    }
    grove.plant(surface,()=>{gust=1});
    window.bayLamps(scene,night,dusk,surface);
    function sail(x,z,s){
      const ship=group(scene,x,.049,z,s);
      const boat=group(ship);
      polygon(boat,'boat',umber,[[-1.331,.309],[1.363,.311],[.711,-.043],[-.734,-.04]],.57,0,0,-.285);
      rod(boat,cedar,[0,.221,0],[0,3.636,0],.03);
      polygon(boat,'mainsail',cream,[[.089,3.343],[.096,.463],[1.136,.482]],.041);
      polygon(boat,'jib','#fa8541',[[-.086,2.687],[-1.018,.42],[-.086,.42]],.036);
      polygon(boat,'pennon','#ef4530',[[0,3.674],[-.686,3.621],[0,3.412]],.021);
      grove.rig(boat);
      batch(boat);
      let sailAway=0;
      spot(ship,'小帆船',0,1.219,0,s*1.664,()=>{sailAway=1;return '船帆兜住了海风。'});
      ticks.push((t,dt)=>{
        sailAway=max(0,sailAway-dt*.126);
        ship.rotation.z=.044*sin(t*1.159+x)+.126*sailAway;
        ship.position.y=.05+.075*cos(t*1.508+x);
        ship.position.x=x+1.851*sin(t*.059+x)+3.699*sin(sailAway*PI);
      });
    }
    sail(6.51,-23,.725);sail(-8.08,-27,.97);sail(-4.96,-44,.76);sail(28,-14,1.17);
    // Keep each existing model and its animation, without three additional
    // render surfaces or separate sets of environmental lights.
    for(const [name,label,x,y,z,s,turn] of [
      ['garden','风车花岛',6.86,10.99,-27,1.107,-.52],
      ['mail','云上邮局',-4.836,17.92,-39,1.037,-.152],
      ['space','星月天文台',-29.77,22.69,-45,1.061,.327]
    ]){
      const model=window.makeQingyuWorld(name);
      const root=group(scene,x,y,z,s);
      root.rotation.order='YXZ';
      root.rotation.set(name==='garden'?.34:.303,turn,0);
      root.add(model.island);window.isleFinish?.(model,clock,name);
      for(const child of [...model.scene.children])if(child.isPointLight)root.add(child);
      const entry=spot(root,label,0,model.focus,0,s*3.98,()=>{});
      entry.model=model;entry.id=name;entry.root=root;
      islands.push(entry);
      ticks.push((t,dt,hover)=>{
        root.position.y=y+.246*sin(t*.693+x);
        root.position.x=x+.455*sin(t*.235);
        root.rotation.y=turn+.072*sin(t*.382);
        model.ticks.forEach(fn=>fn(t,dt,hover===entry?entry.hit:0));
      });
    }
    let gust=0;
    const silk=lightGarden(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),{cast:false});
    const leaves=new T.InstancedMesh(window.qingyuGarden.petal(),silk,95);
    const dummy=new T.Object3D();
    for(let i=0;i<leaves.count;i++)leaves.setColorAt(i,new T.Color(choose(['#ff9887','#ffedb4','#ffbc93'])));
    leaves.frustumCulled=false;scene.add(leaves);
    let slide=0;
    ticks.push((t,dt)=>{
      gust=max(0,gust-dt*.18);slide+=dt*(.082+gust*.22);
      for(let i=0;i<leaves.count;i++){
        const f=(i*.618+slide)%1;
        const r=.023+.017*cos(i);
        dummy.position.set(-4.018+f*7.681+cos(4*i+t)*1.125,6.351-5.467*f,4.5*sin(i*1.64)-1.246);
        dummy.rotation.set(i+f*14,t*1.758+i,t*.387+i);
        dummy.scale.setScalar(r*.42*sqrt(sin(f*PI))*(i<43?1:gust));
        dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);
      }
      leaves.instanceMatrix.needsUpdate=true;
    });
    const gulls=new T.InstancedMesh(pearl,matte,35);
    gulls.frustumCulled=false;scene.add(gulls);
    for(let i=0;i<35;i++)gulls.setColorAt(i,new T.Color(i%5===2?'#fff8da':i%5===0||i%5===4?'#604253':'#ffe5be'));
    ticks.push(t=>{
      for(let i=0;i<7;i++){
        const a=t*.071+i*.109-.388;
        const x=-27*sin(a),z=-27*cos(a),y=6.85+1.336*sin(t*.518+i*1.311)+.51*cos(i);
        for(let j=-2;j<=2;j++){
          const tip=abs(j)===2,beat=sin(t*3.163+i);
          const span=j*(tip?.268:.19)*(1-.099*beat*beat);
          dummy.position.set(x+span*cos(a),y+(j?(tip?.288:.105)*beat+(tip?.046:.054):0),z-span*sin(a));
          dummy.rotation.set(0,a,Math.sign(j)*(.599*beat+(tip?-.26:.25)),'YXZ');
          dummy.scale.set(j?.235:.096,j?.037:.079,j?.108:.238);
          dummy.updateMatrix();gulls.setMatrixAt(5*i+2+j,dummy.matrix);
        }
      }
      gulls.instanceMatrix.needsUpdate=true;
    });
    function update(t,dt,hover) {
      clock.value=t;
      for(const tick of ticks)tick(t,dt,hover);
      for(const tick of scene.userData.assetTicks||[])tick(t,dt,hover);
    }
    const hours=window.bayHours({scene,sun,light,fill,night,dusk,sky,refresh:invalidate});
    function season(page){flying.value=page==='prep'?1:0;hours.page(page)}
    meadow();if(window.duneGrass)window.duneGrass(scene,clock,night,surface,grove);
    batch(terrain);window.mountPierTrim(scene);
    scene.userData.refreshSun();
    return {scene,update,season,spots,islands,ripple,hours};
  };
})();
