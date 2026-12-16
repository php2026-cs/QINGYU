// Tiny, self-contained dioramas. Dimensions are in island units, +Y up, +Z front.
(() => {
  const T = window.THREE;
  if (!T) return;
  const {sin, cos, PI, sqrt, max, min, pow} = Math, tau = PI*2;
  const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
  const clay = new T.MeshStandardMaterial({roughness:.82});
  const gloss = new T.MeshStandardMaterial({roughness:.33,metalness:.12});
  const luminous = new T.MeshBasicMaterial();
  const shapes = new Map();
  function shape(key, make) {
    if (!shapes.has(key)) shapes.set(key,make());
    return shapes.get(key);
  }
  const sphere = new T.SphereGeometry(1,24,16);
  const pearl = new T.SphereGeometry(1,12,9);
  const seed = new T.SphereGeometry(1,7,5);
  const block = new T.BoxGeometry(1,1,1,5,5,5);
  const pos = block.attributes.position, normal = block.attributes.normal;
  for (let i=0;i<pos.count;i++) {
    const u = new T.Vector3().fromBufferAttribute(pos,i);
    const inside = u.clone().clampScalar(-.34,.34);
    const n = u.sub(inside).normalize();
    const v = inside.addScaledVector(n,.16);
    pos.setXYZ(i,v.x,v.y,v.z);
    normal.setXYZ(i,n.x,n.y,n.z);
  }
  const rect = new T.BoxGeometry();
  const up = V(0,1);
  function group(parent,x=0,y=0,z=0,s=1) {
    const root = new T.Group();
    root.position.set(x,y,z);
    root.scale.setScalar(s);
    parent.add(root);
    return root;
  }
  function put(parent,geo,color,x,y,z,a=1,b=a,c=a,mat=clay) {
    const p = new T.Mesh(geo,mat);
    p.position.set(x,y,z);
    p.scale.set(a,b,c);
    p.userData.tint = color;
    parent.add(p);
    return p;
  }
  const ball = (p,c,x,y,z,r,h=r,d=r,m) =>
    put(p,r>.38?sphere:r>.105?pearl:seed,c,x,y,z,r,h,d,m);
  const box = (p,c,x,y,z,w,h,d,m) => put(p,block,c,x,y,z,w,h,d,m);
  const bar = (p,c,x,y,z,w,h,d,m) => put(p,rect,c,x,y,z,w,h,d,m);
  function cyl(p,c,x,y,z,r,h,ratio=1,n=32,m) {
    return put(p,shape(`c${ratio}/${n}`,()=>new T.CylinderGeometry(ratio,1,1,n)),c,x,y,z,r,h,r,m);
  }
  function hoop(p,c,x,y,z,r,t,m) {
    const k = Math.round(t/r*1000)/1000;
    return put(p,shape('h'+k,()=>new T.TorusGeometry(1,k,8,48)),c,x,y,z,r,r,r,m);
  }
  const belt = (...args) => {const b=hoop(...args);b.rotation.x=PI/2;return b};
  function rod(p,c,a,b,r,ratio=1,m) {
    const start = V(...a), d = V(...b).sub(start), center=start.addScaledVector(d,.5);
    const item=cyl(p,c,...center.toArray(),r,d.length(),ratio,9,m);
    item.quaternion.setFromUnitVectors(up,d.normalize());
    return item;
  }
  function polygon(p,key,c,points,depth,x=0,y=0,z=0,m=clay) {
    const geo=shape(key,()=>{
      const s=new T.Shape(points.map(([a,b])=>new T.Vector2(a,b)));
      s.closePath();
      return new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSegments:3,
        bevelSize:min(.036,depth*.3),bevelThickness:min(.04,depth*.3)});
    });
    return put(p,geo,c,x,y,z,1,1,1,m);
  }
  function star(p,x,y,z,r,c='#ffcf45',m=gloss) {
    const pts=Array.from({length:10},(_,i)=>{
      const a=i*PI/5, s=i%2?.51:1;
      return [s*sin(a),s*cos(a)];
    });
    const g=group(p,x,y,z,r);
    polygon(g,'star',c,pts,.3,0,0,-.15,m);
    return g;
  }
  const colors={wood:'#944932',bark:'#703b32',cream:'#fff3d1',gold:'#ffb333',
    red:'#e74e34',leaf:'#4c955b',sea:'#21858b',dark:'#41262b',blue:'#28465e'};
  const {wood,bark,cream,gold,red,leaf,sea,dark,blue}=colors;
  // Flatten the static parts of each moving assembly into GPU instances.
  // The hit id stays with the individual instance, including the hidden back side.
  function batch(root) {
    root.updateWorldMatrix(true,true);
    const inverse=root.matrixWorld.clone().invert(), batches=new Map(), children=[];
    function scan(obj,id) {
      if (obj.userData.moving) { children.push(obj); return; }
      id=obj.userData.action||id;
      if (obj.isMesh) {
        const key=obj.geometry.id+'_'+obj.material.id;
        if (!batches.has(key)) batches.set(key,[]);
        batches.get(key).push([obj,id]);
      } else obj.children.forEach(child=>scan(child,id));
    }
    root.children.forEach(c=>scan(c,root.userData.action));
    children.forEach(c=>root.attach(c));
    for (const child of root.children.slice()) if (!child.userData.moving) root.remove(child);
    for (const items of batches.values()) {
      const [{geometry,material}]=items[0];
      const mesh=new T.InstancedMesh(geometry,material,items.length);
      mesh.userData.keys=[];
      items.forEach(([obj,id],i)=>{
        mesh.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,obj.matrixWorld));
        mesh.setColorAt(i,new T.Color(obj.userData.tint));
        mesh.userData.keys.push(id);
      });
      mesh.castShadow=material!==luminous && !root.userData.moving;
      mesh.receiveShadow=material!==luminous;
      root.add(mesh);
    }
    for (const c of children) batch(c);
  }
  function create(name) {
    let state=3919;
    const rand=()=> (state=Math.imul(state,1664525)+1013904223>>>0)/4294967296;
    const pick=arr=>arr[Math.floor(rand()*arr.length)];
    const scene=new T.Scene(), island=group(scene), actions=new Map(), ticks=[];
    const night=name==='space';
    const sunny=new T.DirectionalLight(night?0xffe4be:0xfff0cf,night?2:2.23);
    sunny.position.set(-5,8,5);
    sunny.castShadow=true;
    sunny.shadow.mapSize.set(1024,1024);
    Object.assign(sunny.shadow.camera,{left:-5.6,right:5.6,top:6.2,bottom:-4.6,near:1,far:25});
    sunny.shadow.normalBias=.019;
    sunny.shadow.bias=-.00035;
    sunny.shadow.radius=2;
    const rim=new T.DirectionalLight(night?0xb6bbff:0xffe7c3,night?3.3:2.05);
    rim.position.set(2,4,-4);
    scene.add(new T.HemisphereLight(night?0xffe2ff:0xfffaff,night?0xc382b8:0xffbbac,1.64),sunny,rim);
    function move(p,...args) {
      const g=group(p,...args);
      g.userData.moving=true;
      return g;
    }
    function secret(p,title,text,callback) {
      const id=actions.size+1;
      p.userData.action=id;
      actions.set(id,{title,text,callback});
      return id;
    }
    const link=(p,id)=>{p.userData.action=id;return p;};
    // Curved wings and a tiny, blinking face shared by the island's residents.
    function face(p,x,y,z,s=1) {
      const f=group(p,x,y,z,s);
      for(const k of [-1,1]){
        ball(f,dark,k*.131,0,0,.029,.046,.025,gloss);
        ball(f,'#fff7e5',k*.13-.008,.017,.023,.008);
        ball(f,'#ff907e',k*.205,-.052,-.02,.046,.024,.025);
        rod(f,dark,[k*.036,-.05,.036],[0,-.069,.039],.009);
      }
    }
    function cat(x,y,z,s,angle=0,bunny=false) {
      const p=move(island,x,y,z,s);
      p.rotation.y=angle;
      const coat=bunny?'#fff5ed':'#ff9a3b';
      let jump=0;
      const id=secret(p,bunny?'月兔':'橘子猫',bunny?'月兔替你把愿望藏进了星星里。':'呼噜，呼噜。橘子想再玩一次。',()=>jump=1);
      ball(p,coat,0,.27,0,.29,.32,.255);
      ball(p,cream,0,.25,.14,.214,.238,.155);
      const tail=group(p,.1,.16,-.19);
      ball(tail,coat,.2,.008,0,.29,.08,.082).rotation.z=.3;
      ball(tail,cream,.42,.079,0,.09);
      for(const k of [-1,1]){
        ball(p,cream,k*.14,.077,.19,.117,.078,.14);
        if(bunny){
          const ear=group(p,.15*k,.83,0);
          ear.rotation.z=-k*.17;
          ball(ear,coat,0,.17,0,.1,.32,.09);
          ball(ear,'#f8adab',0,.19,.046,.061,.24,.055);
        }else{
          const ear=cyl(p,coat,.235*k,.829,-.028,.162,.31,.08,14);
          ear.rotation.z=-k*.34;
          ball(p,'#ff8275',k*.252,.84,.04,.063,.083,.044);
        }
      }
      ball(p,coat,0,.611,0,.38,.312,.316);
      ball(p,cream,0,.548,.154,.307,.218,.175);
      if(!bunny)for(let i=-1;i<=1;i++)ball(p,'#c45929',i*.078,.824,.218,.022,.065,.032).rotation.x=-.72;
      face(p,0,.614,.301);
      belt(p,bunny?'#59b9be':red,0,.394,0,.255,.052);
      ball(p,gold,0,.341,.306,.055,.06,.05,gloss);
      ticks.push((t,dt,over)=>{
        jump=max(0,jump-dt*1.34);
        p.position.y=y+.48*sin(jump*PI)+.01*sin(2*t);
        p.rotation.z=(over===id?.135:0)+.13*sin(t*8)*jump;
        p.rotation.y=angle+jump*tau;
      });
      return id;
    }
    function cloud(x,y,z,s,rose=false) {
      const p=move(island,x,y,z,s);
      for(let k=0;k<5;k++)rand();
      ticks.push(t=>p.position.y=y+.092*sin(t*.8+x));
      return p;
    }
    function pennant(p,a,b,n,drop=.3) {
      let last=a;
      for(let i=1;i<=n;i++){
        const x=i/n,pt=a.map((v,j)=>v+(b[j]-v)*x-(j===1?sin(PI*x)*drop:0));
        rod(p,bark,last,pt,.012);
        const flag=group(p,...last.map((v,j)=>(v+pt[j])/2));
        flag.rotation.y=-Math.atan2(pt[2]-last[2],pt[0]-last[0]);
        flag.rotation.z=Math.atan2(pt[1]-last[1],Math.hypot(pt[2]-last[2],pt[0]-last[0]));
        polygon(flag,'flag',[red,gold,cream,sea][i%4],[[-.085,0],[.085,0],[.01,-.208]],.009);
        last=pt;
      }
    }
    function windowPane(p,x,y,z,r,lit) {
      const disk=(c,d,offset,m)=>cyl(p,c,x,y,z+offset,d,.066,1,32,m).rotateX(PI/2);
      disk(bark,r*1.22,-.02);
      disk(lit?'#ffce5f':'#266580',r,0,lit?luminous:gloss);
      hoop(p,cream,x,y,z+.037,r,.027);
      bar(p,cream,x,y,z+.04,r*1.9,.033,.039);
      bar(p,cream,x,y,z+.04,.033,1.9*r,.039);
    }
    const view={garden:[.72,7.99,.24,.32],mail:[.09,7.65,.48,.17],space:[.35,8.16,.4,.26]}[name];
    function flower(p,x,y,z,r) {
      const a=rand()*tau;
      const h=r*1.9;
      rod(p,leaf,[x,y,z],[x,y+h,z],.013);
      const f=group(p,x,y+h,z,r);
      f.rotation.set(-.66-rand()*.54,rand()*1.9-.9,a);
      const c=pick(['#fffced','#ff6d59','#ffd654','#fff2e7','#ff9cab']);
      for(let i=0;i<5;i++){
        const t=tau*i/5;
        put(f,seed,c,.57*sin(t),.57*cos(t),0,.33,.54,.28).rotation.z=-t;
      }
      ball(f,'#ffb126',0,0,.23,.38,.38,.26);
    }
    function garden(){
      // An irregular, terraced root ball. Pebbles, trailing leaves and stems
      // go all the way around the underside, including below eye level.
      const ground=group(island);
      const section=[[0,-2.02],[.48,-1.93],[.77,-1.73],[1.61,-1.5],[2.17,-1.3],
        [2.65,-.93],[2.94,-.64],[3.04,-.34],[3.03,-.17],[2.8,-.02],[0,-.02]];
      const ring=shape('rock',()=>{
        const geo=new T.LatheGeometry(section.map(([a,b])=>new T.Vector2(a,b)),60);
        const arr=geo.attributes.position;
        for(let i=0;i<arr.count;i++){
          const angle=Math.floor(i/section.length)*tau/60;
          const k=1+.027*sin(angle*9)+.022*sin(angle*5+1.7);
          arr.setXYZ(i,arr.getX(i)*k,arr.getY(i),arr.getZ(i)*k);
        }
        geo.computeVertexNormals();return geo;
      });
      put(ground,ring,'#807a68',0,0,0);
      cyl(ground,'#688159',0,-.067,0,3.034,.132,1,68);
      for(let i=0;i<69;i++){
        const a=i*2.39996,p=group(ground);p.rotation.y=a;
        const r=2.87+.206*rand(),h=.28+rand()*.35;
        const tint=pick(['#566759','#6c7168','#837b66','#887660','#7d837a']);
        window.sprig(p,'rock',0,-.33-h*.56,r-.165,.25+.25*rand(),h,.27,tint);
        window.sprig(p,'rock',.09,-.9-h*.67,r*.765,.32+.45*rand(),h*1.37,.48,tint);
        window.sprig(p,'leaf',0,-.058,r,.274+.21*rand(),.39,.266,pick(['#f5ffa0','#aae3a8','#e2f7af']));
        if(i%4===1){
          let last=[0,0,3.11],n=6+Math.floor(rand()*9);
          for(let j=0;j<n;j++){
            const f=1-j/(n+1),x=.071*sin(j*.8+i),z=3.14+.061*sin(j*.62);
            const next=[x,-.08-j*.114,z];
            rod(p,'#526947',last,next,.011*f);
            window.sprig(p,'leaf',x+.065*(j%2?1:-1),next[1],z,.157*f,.238*f,.129*f,'#c5e798');
            last=next;
          }
        }
      }
      for(let i=0;i<30;i++){
        const a=i*2.4;
        window.sprig(ground,'rock',1.27*cos(a),-1.51,1.27*sin(a),.54,rand()*.75+.36,.48,i%2?'#817971':'#627273')
      }
      // Stone path spirals from the cottage to a little wooden gate.
      for(let i=0;i<10;i++){
        const z=.59+i*.256, x=-.38+sin(i*.42)*.58;
        ball(ground,i%2?'#ffdfa2':'#f2bb83',x,.021,z,.34+rand()*.13,.047,.14).rotation.y=.27*sin(i);
        ball(ground,'#ddb174',x+.45,.018,z-.085,.075,.025,.06);
      }
      function fence(a,n,r) {
        let prev;
        for(let i=0;i<=n;i++){
          const phi=a+i*.208,x=r*sin(phi),z=r*cos(phi);
          const picket=group(ground,x,0,z);picket.rotation.y=phi;
          box(picket,cream,0,.258,0,.131,.542,.109);
          cyl(picket,'#faab56',0,.558,0,.106,.127,.03,4);
          if(prev)for(const h of [.176,.376])rod(ground,'#e6ab6d',[prev.x,h,prev.z],[x,h,z],.046);
          prev={x,z};
        }
      }
      fence(.16,5,2.77);fence(-1.31,4,2.76);fence(2.47,6,2.82);
      for (let i=0;i<340;i++){
        const a=tau*rand(),r=1.25+1.85*sqrt(rand()),x=r*sin(a),z=r*cos(a);
        if (z>.32&&Math.abs(x+.38-.58*sin((z-.59)*1.64))<.54)continue;
        if(i%4===0) flower(ground,x,.015,z,.052+.067*rand());
        else {
          const h=.048+.11*rand();
          window.sprig(ground,'leaf',x,.024,z,.08,h+.066,.1).rotation.z=rand()-.5;
        }
      }
      const mill=group(island,-.49,0,-.47);
      mill.rotation.y=-.102;
      cyl(mill,'#ffd889',0,1.35,0,1.07,2.67,.685,48);
      cyl(mill,'#d77549',0,.117,0,1.104,.23,.967,48);
      for(let i=0;i<30;i++){
        const b=group(mill);b.rotation.y=i*tau/30;
        box(b,i%3?'#dd8e57':'#bf6546',0,.14,1.068,.207,.174,.079);
        for(let j=0;j<3;j++){
          if(rand()<.61)continue;
          const y=.39+j*.73+rand()*.31;
          box(b,pick(['#f4be97','#ffc088','#e69165']),0,y,1.073-y*.126,.164,.08,.034);
        }
      }
      for(const [y,r] of [[.278,1.051],[1.587,.88],[2.53,.79],[2.672,.955]])belt(mill,wood,0,y,0,r,.048);
      // The three courses of overlapping tiles are individually modelled.
      cyl(mill,'#bd3f2b',0,3.12,0,1.046,.943,.082,48);
      for(let j=0;j<4;j++){
        const n=32-j*6, r=1.027-j*.238;
        for(let i=0;i<n;i++){
          const p=group(mill);p.rotation.y=(i+j*.53)*tau/n;
          box(p,pick(['#e2542d','#f46b36','#fd823c','#df492d']),0,2.737+j*.232,r-.058,r*tau/n+.034,.122,.453).rotation.x=.76;
        }
      }
      cyl(mill,wood,0,3.708,0,.033,.524);
      ball(mill,gold,0,3.555,0,.142,.11,.142,gloss);
      ball(mill,gold,0,3.99,0,.06);
      polygon(mill,'vane',red,[[0,0],[.5,-.05],[.38,-.145],[.54,-.255],[0,-.22]],.026,0,3.95,0);
      const litWindows=move(mill);
      const room=new T.PointLight(0xff9d39,0,3);
      room.position.set(-.82,.64,1);scene.add(room);
      let lit=false;
      const lamp=secret(mill,'风车小屋','窗台亮了，晚风也暖了一点。',()=>{
        lit=!lit;litWindows.visible=lit;room.intensity=lit?1.65:0;
        return lit?'小屋亮起了蜂蜜色的灯。':'灯熄了，留一扇窗给星光。';
      });
      litWindows.visible=false;link(litWindows,lamp);
      for (let i=0;i<6;i++){
        const p=group(mill);p.rotation.y=i*tau/6;
        const q=group(litWindows);q.rotation.y=p.rotation.y;
        const y=i===0?.81:1.056,r=i===0?.128:.196;
        if (i===0){
          for (const [w,c,z] of [[.41,bark,1],[.339,sea,1.039]]){
            box(p,c,0,.436,z,2*w,.855,.114);
            cyl(p,c,0,.807,z,w,.11).rotation.x=PI/2;
          }
          for(let j=-2;j<=2;j++)bar(p,'#1c6772',j*.112,.39,1.1,.013,.62,.014);
          ball(p,gold,.232,.443,1.117,.051,.051,.05,gloss);
          box(p,'#ebaf77',0,.07,1.131,1.04,.138,.334);
        }else{
          for(const k of [-1,1])box(p,sea,k*.31,y,.914,.149,.44,.086).rotation.y=k*.25;
          box(p,wood,0,y-.267,.97,.7,.074,.175);
          for(let k=-2;k<=2;k++)ball(p,k%2?leaf:red,k*.114,y-.193,1.011,.079);
        }
        const z=i===0?1.124:.967;
        windowPane(p,0,y,z,r,false);
        windowPane(q,0,y,z+.016,r,true);
        if(i!==0)windowPane(p,0,2.084,.815,.145,true);
      }
      const wheel=move(mill,0,2.263,1.166);
      let wind=0;
      const blades=secret(wheel,'风车叶片','起风了！花瓣搭上了顺风车。',()=>{wind=1;});
      rod(mill,bark,[0,2.263,.68],[0,2.263,1.19],.155);
      for(let i=0;i<4;i++){
        const wing=group(wheel);wing.rotation.z=i*PI/2;
        box(wing,wood,0,.943,0,.079,1.924,.099);
        polygon(wing,'sail',cream,[[.016,.495],[.287,.597],[.47,1.812],[.016,1.884]],.045);
        bar(wing,'#b05230',.378,1.205,.046,.039,1.27,.052).rotation.z=-.148;
        for(let j=0;j<=5;j++)bar(wing,j===5?red:'#e29554',.137+j*.018,.61+.238*j,.06,.31+j*.037,j===5?.108:.033,.036);
      }
      ball(wheel,red,0,0,.025,.235,.235,.164);
      hoop(wheel,gold,0,0,.144,.142,.036,gloss);
      ball(wheel,cream,0,0,.181,.094);
      let spin=-.61;
      ticks.push((t,dt,over)=>{
        wind=max(0,wind-dt*.21);
        spin-=dt*(.234+wind*3.74+(over===blades?.35:0));
        wheel.rotation.z=spin;
      });
      function pine(x,z,s){
        const p=group(ground,x,0,z,s);
        cyl(p,bark,0,.374,0,.096,.75);
        window.sprig(p,'fir',0,.27,0,.58,1.32,.58);
      }
      pine(-2.14,-.87,1.13);pine(-1.53,-1.81,1.47);pine(1.25,-1.95,1.1);pine(2.31,-.79,.86);
      pine(-2.38,.077,.68);pine(.58,-2.45,.7);
      const tree=group(ground,1.62,0,.11);
      cyl(tree,wood,0,.689,0,.092,1.378,.62);
      for(const k of [-1,1])rod(tree,wood,[0,.62,0],[k*.47,1.46,.136*k],.06,.59);
      const crown=move(tree,0,1.49,0);
      let gust=0;
      const blossoms=secret(crown,'樱花树','接住一阵樱花雨。',()=>{gust=1;});
      link(tree,blossoms);
      for(let i=0;i<23;i++){
        const a=i*2.39,r=sqrt(i/22)*.792,h=1.05-.85*r+rand()*.15;
        const c=i<7?'#ffb59c':pick(['#ff8e87','#ffb0a1','#fd8478','#ff928e']);
        rod(crown,'#795442',[0,-.19,0],[r*sin(a),h-.37,r*cos(a)],.027,.29);
        window.sprig(crown,'sakura',r*sin(a),h-.203,r*cos(a),.545,.51,.54);
      }
      const petals=Array.from({length:24},(_,i)=>{
        const p=move(island);
        ball(p,i%2?'#ff958d':'#ffdfb6',0,0,0,.086,.031,.049);
        return p;
      });
      let fall=0;
      ticks.push((t,dt,over)=>{
        gust=max(0,gust-dt*.19);fall+=dt*(.204+.37*gust);
        crown.rotation.z=(.028+(over===blossoms?.056:0)+.24*gust)*sin(t*2+gust*18);
        petals.forEach((p,i)=>{
          p.visible=i<8||gust>.02||wind>.19;
          const q=(fall+i*.617)%1;
          p.position.set(1.71+sin(i)*.84-q*(2.6+wind*2)+.315*sin(t+i),1.962-q*2.03,cos(i*2.16)*.597+.43+q*1.7);
          p.rotation.set(i+t*3,q*8,i+q*5);
          p.scale.setScalar(sqrt(sin(q*PI)));
        });
      });
      cat(1.017,.055,1.84,1.17,.21);
      const bridge=group(ground,-1.646,0,1.267);
      bridge.rotation.y=-.46;
      rod(bridge,bark,[0,0,0],[0,.87,0],.06);
      box(bridge,red,0,.743,0,.48,.355,.405);
      box(bridge,cream,0,.759,.202,.324,.146,.025);
      bar(bridge,bark,0,.756,.221,.233,.041,.013);
      box(bridge,gold,0,.936,0,.561,.103,.483);
      const note=move(bridge,0,.965,.074);
      let sent=0;
      const post=secret(bridge,'小邮箱','收到一封信：今天不用事事满分。',()=>sent=1);
      link(note,post);letter(note,.61);
      ticks.push((t,dt,over)=>{
        sent=max(0,sent-dt*.32);note.position.y=.873+sin(sent*PI)*1.75+(over===post?.178:0);
        note.rotation.y=tau*sent;
      });
      // A secret to reward turning the island around.
      const patch=group(ground,-.33,0,-2.07);
      let mushroom=0;
      const fungi=secret(patch,'背面的蘑菇','找到了！这里住着三颗小蘑菇。',()=>mushroom=1);
      for(let i=-1;i<=1;i++){
        const bud=move(patch,i*.45,0,i===0?-.237:0);
        link(bud,fungi);
        cyl(bud,cream,0,.21,0,.164,.415,.74,16);
        ball(bud,red,0,.463,0,.354,.245,.354);
        for(let j=0;j<8;j++)ball(bud,cream,.25*cos(j*2.4),.63,.25*sin(j*2.4),.045);
        ticks.push((t,dt,over)=>{
          mushroom=max(0,mushroom-dt*.12);
          bud.scale.setScalar((i===0?1.24:.817)+(over===fungi?.125:0)+mushroom*.25*(1+sin(t*8+i)));
        });
      }
      const balloon=move(island,-3.016,2.616,-.59,.66);
      aerostat(balloon,red,cream,1);
      let lift=0;
      const fly=secret(balloon,'旅行气球','气球飞向小岛的另一边。',()=>lift=1);
      ticks.push((t,dt,over)=>{
        lift=max(0,lift-dt*.154);
        const a=tau*lift;
        balloon.position.set(-3.77*cos(a)+.094*sin(t*.57),2.39+.138*sin(t)+sin(lift*PI)*1.158+(over===fly?.132:0),-.36+3.267*sin(a));
        balloon.rotation.z=.077*sin(t);
      });
      cloud(-3.34,-.695,.24,.723);cloud(2.98,1.597,-1.93,.737);
      cloud(.377,-1.88,-2.424,.72);
    }
    function letter(p,s=1){
      const item=group(p,0,0,0,s);
      box(item,cream,0,0,0,.672,.415,.104);
      polygon(item,'letter','#ffd597',[[-.305,.199],[.302,.199],[0,-.038]],.016,0,0,.052);
      ball(item,red,0,-.016,.076,.066,.066,.028);
      return item;
    }
    function aerostat(p,paint,other,s) {
      const envelope=group(p,0,0,0,s);
      // Alternating curved gores, ribbed rather than a painted sphere.
      const geo=shape('gores',()=>{
        const path=[[.016,1.02],[.266,.994],[.531,.848],[.726,.607],[.819,.313],
          [.811,.027],[.711,-.275],[.514,-.542],[.265,-.793],[.2,-.901]];
        const positions=[],indices=[];
        for(let j=0;j<path.length;j++)for(let i=0;i<=6;i++){
          const a=tau/14*i/6,r=path[j][0]*(1+.048*sin(i/6*PI));
          positions.push(sin(a)*r,path[j][1],cos(a)*r);
          if(j&&i){
            const k=positions.length/3-1;
            indices.push(k-8,k-1,k,k-8,k,k-7);
          }
        }
        const geom=new T.BufferGeometry();
        geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geom.setIndex(indices);geom.computeVertexNormals();return geom;
      });
      for(let i=0;i<14;i++)put(envelope,geo,i%2?paint:other,0,0,0).rotation.y=i*tau/14;
      belt(envelope,gold,0,-.85,0,.244,.045);
      ball(envelope,gold,0,1.018,0,.098,.044,.098);
      cyl(envelope,bark,0,-.91,0,.178,.112);
      for(const k of [-1,1])for(const h of [-1,1])
        rod(envelope,bark,[k*.171,-.914,h*.089],[k*.2,-1.246,h*.14],.019);
      box(envelope,'#ce6d36',0,-1.36,0,.461,.273,.363);
      box(envelope,gold,0,-1.239,0,.498,.069,.416);
    }
    function postOffice() {
      const teal='#177a82',coral='#f1583b',brass='#ed9c3d';
      const keel=group(island);
      const envelope=group(keel,0,1.475,0);
      const meridian=shape('aero-silk',()=>{
        const v=[],indices=[];
        for(let i=0;i<=40;i++)for(let j=0;j<=6;j++){
          const a=PI*i/40, phi=j*tau/96;
          const r=sin(a)*(1+.145*cos(a))*(1+.026*sin(j*PI/6));
          v.push(3.21*cos(a),1.526*r*cos(phi),1.526*r*sin(phi));
          if(i&&j){
            const k=v.length/3-1;
            indices.push(k-8,k-1,k,k-8,k,k-7);
          }
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(v,3));
        g.setIndex(indices);g.computeVertexNormals();return g;
      });
      let speed=0;
      const sails=secret(envelope,'飞船气囊','顺风出发，去下一朵云。',()=>speed=1);
      for(let i=0;i<16;i++){
        const strip=put(envelope,meridian,i%2?cream:coral,0,0,0);
        strip.rotation.x=i*tau/16;
      }
      for(const x of [-2.56,-2.412,-1.704,1.971,2.131,2.807]){
        const r=sqrt(1-(x/3.21)**2)*(1+.145*x/3.21)*1.038;
        const strap=hoop(envelope,x===1.971||x===-2.412?teal:brass,x,0,0,1,.032/r,gloss);
        strap.rotation.y=PI/2;strap.scale.set(1.526*r,1.526*r,1);
      }
      for(const k of [-1,1]){
        rod(envelope,teal,[3.055*k,0,0],[3.278*k,0,0],k>0?.596:.463,.47);
        ball(envelope,gold,3.254*k,0,0,.167,.29,.29,gloss);
      }
      for(let i=0;i<4;i++){
        const fin=group(envelope);fin.rotation.x=i*PI/2;
        polygon(fin,'fin',teal,[[-2.18,.46],[-2.76,1.26],[-3.67,1.39],[-3.52,.569],[-2.953,.095]],.172,0,0,-.086);
        for(const k of [-1,1]){
          bar(fin,gold,-3.366,.936,.129*k,.105,.73,.026).rotation.z=.163;
          star(fin,-3.031,.893,.144*k,.192,cream);
        }
      }
      const emblem=group(envelope,.24,.14,1.618);
      for(const k of [-1,1])for(let j=0;j<3;j++) {
        const length=.81-.155*j;
        box(emblem,gold,k*(.41+length/2),.164-j*.152,.035,length,.132,.143,gloss).rotation.z=k*.12;
      }
      cyl(emblem,teal,0,0,.041,.576,.122,1,48).rotation.x=PI/2;
      hoop(emblem,gold,0,0,.108,.551,.043,gloss);
      letter(group(emblem,0,0,.151),1.105);
      // Suspension ropes, flags, wooden ribs, and a turquoise observation deck.
      for(const k of [-1,1]){
        for(const x of [-2.45,-1.704,1.971,2.813]){
          const r=sqrt(1-(x/3.21)**2)*(1+.145*x/3.21);
          rod(keel,bark,[x,1.399,r*k*1.572],[x*.768,-1.39,k*.603],.025);
          rod(keel,brass,[x*.768,-1.39,k*.603],[x*.768,-1.012,k*.603],.067);
        }
        pennant(keel,[-1.511,.376,k*1.077],[1.699,.376,k*1.09],12,.532);
      }
      const deck=group(keel,0,-1.494,0);
      const ribs=[[0,-.653],[.45,-.601],[.72,-.427],[.891,-.113],[.954,.14],[.977,.239],[.944,.334],[0,.334]];
      const hull=shape('gondola',()=>new T.LatheGeometry(ribs.map(([a,b])=>new T.Vector2(a,b)),64));
      put(deck,hull,teal,0,0,0,2.576,1,.91);
      for(const [y,r,c] of [[.312,.965,wood],[.221,.983,gold],[-.237,.842,brass],[-.492,.657,teal]]){
        belt(deck,c,0,y,0,1,.033,gloss).scale.set(2.55*r,.907*r,1.133);
      }
      for(let i=0;i<24;i++){
        const t=tau*i/24, x=2.384*sin(t),z=.822*cos(t);
        rod(deck,wood,[x,.321,z],[x,.626,z],.028);
        ball(deck,gold,x,.626,z,.051,.051,.051,gloss);
      }
      belt(deck,brass,0,.626,0,1,.019).scale.set(2.385,.823,1.5);
      for(const k of [-1,1])for(let j=-3;j<=3;j++){
        const p=group(deck,j*.497,.011,k*.833*sqrt(1-(j*.497/2.394)**2));
        p.rotation.y=(k===1?0:PI)+k*j*.092;
        windowPane(p,0,0,0,.134,j%2);
      }
      const cabin=group(deck,-.527,.331,0);
      const lanterns=move(island);
      let lit=false;
      const windows=secret(cabin,'邮局小屋','邮局亮灯了，欢迎来寄信。',()=>{
        lit=!lit;lanterns.visible=lit;return lit?'邮局亮灯了，欢迎来寄信。':'晚安，明天再见。';
      });
      link(lanterns,windows);lanterns.visible=false;
      box(cabin,'#eda254',0,.38,0,1.899,.804,1.072);
      for(const k of [-1,1]){
        for(let j=-1;j<=1;j++){
          box(cabin,wood,.538*j,.375,k*.532,.438,.476,.069);
          box(cabin,blue,.538*j,.375,k*.571,.381,.407,.051,gloss);
          box(lanterns,'#ffca5c',.538*j-.527,-.788,k*.581,.381,.407,.051,luminous);
          bar(cabin,cream,.538*j,.375,k*.609,.038,.419,.045);
          bar(cabin,cream,.538*j,.375,k*.609,.39,.038,.045);
        }
        box(cabin,teal,0,.859,k*.361,2.123,.138,.779).rotation.x=k*.296;
        for(let j=-6;j<=6;j++){
          rod(cabin,j%2?'#448f86':'#3b9e91',[j*.16,.994,0],[j*.16,.793,k*.71],.057);
        }
      }
      box(cabin,brass,0,.974,0,2.205,.117,.154);
      cat(.865,-1.132,.148,1.065,.614,true);
      const prop=move(island,-2.708,-1.239,.021);
      let thrust=0,angle=0;
      const engine=secret(prop,'螺旋桨','螺旋桨加速，送信去喽！',()=>thrust=1);
      rod(keel,wood,[-1.983,-1.312,0],[-2.766,-1.194,0],.146);
      for(let i=0;i<3;i++){
        const p=group(prop);p.rotation.x=i*tau/3;
        ball(p,coral,0,.512,0,.1,.568,.165);
        ball(p,cream,0,.933,0,.101,.12,.106);
      }
      ball(prop,gold,0,0,0,.228,.228,.228,gloss);
      ticks.push((t,dt,over)=>{
        thrust=max(0,thrust-dt*.294);speed=max(0,speed-dt*.29);
        angle+=dt*(1.786+thrust*13+speed*7+(over===engine?2:0));
        prop.rotation.x=angle;
        island.rotation.z=.024*sin(t*1.5)+.098*speed;
        island.rotation.y=-.43*speed*sin(speed*PI);
      });
      // A flock of rotating mail, plus a parcel tucked behind the wheelhouse.
      let flight=0;
      const parcel=group(keel,-1.543,-.891,-.291);
      box(parcel,red,0,0,0,.542,.485,.547);
      box(parcel,gold,0,0,0,.108,.498,.562);box(parcel,gold,0,0,0,.556,.498,.11);
      const gift=secret(parcel,'船尾的包裹','开箱啦！今天的祝福，见者有份。',()=>flight=1);
      const letters=[];
      for(let i=0;i<10;i++){
        const e=move(island);
        letter(e,i<3?1:.688);
        if(i<3)secret(e,['金色信笺','顺风信','远方来信'][i],
          ['给今天的你：慢一点也没关系。','有风的时候，试着松一松肩膀。','给自己留一点喜欢的时间。'][i],()=>flight=1);
        else link(e,gift);
        letters.push(e);
      }
      ticks.push((t,dt)=>{
        flight=max(0,flight-dt*.224);
        letters.forEach((p,i)=>{
          const a=i*2.094+.24*sin(t*.62)+flight*tau;
          p.visible=i<3||flight>.02;
          if(i<3)p.position.set(3.68*sin(a),-1.924+.36*sin(t*1.54+i)+sin(flight*PI)*1.536,2.665*cos(a));
          else p.position.set(3.486*sin(i+a),-2.31+((1-flight)*6.953+i*.7)%5.784,2.45*cos(i+a));
          p.rotation.set(.1*sin(t),a*.17,.26*cos(t*1.4+i));
        });
      });
      cloud(-3.418,-.845,-1.34,.879);cloud(2.631,-1.991,-1.392,1.025);
      cloud(-.228,-2.924,.718,.638);
    }
    function observatory(){
      const brass='#e79a4c',midnight='#403479',iris='#776bb6',aqua='#3fa2ac';
      const planet=group(island,0,-.39,0);
      let glow=false;
      const lamp=new T.PointLight(0xff843e,0,5.4);
      lamp.position.set(1.84,1.851,2.609);scene.add(lamp);
      const light=secret(planet,'星球','星球醒来了。',()=>{
        glow=!glow;lamp.intensity=glow?7:0;lights.visible=glow;
        return glow?'你点亮了整座天文台。':'关掉灯，看看天上的星星。';
      });
      // A little hollow world with brass meridians and inset portholes.
      const planetShell=shape('lower-orb',()=>new T.SphereGeometry(2.331,64,28,0,tau,PI/2,PI/2));
      put(planet,planetShell,midnight,0,0,0,1,.972,1,gloss);
      for(let i=0;i<4;i++){
        const d=.555+i*.424;
        belt(planet,i%2?brass:iris,0,-d,0,sqrt(2.331**2-(d/.972)**2),i%2?.022:.052,gloss);
      }
      cyl(planet,iris,0,.067,0,2.34,.157,1,64);
      belt(planet,brass,0,.135,0,2.34,.066,gloss);
      const lights=move(island);
      link(lights,light);lights.visible=false;
      for(let i=0;i<16;i++){
        const p=group(planet);p.rotation.y=i*tau/16;
        const s=group(lights,0,-.39,0);s.rotation.y=p.rotation.y;
        windowPane(p,0,-.218,2.322,.128,true);
        star(p,0,-.762,2.223,.128,gold);
        star(s,0,-.762,2.25,.138,'#fff7ad',luminous);
        const curve=group(p);curve.rotation.z=.03;
        for(let j=0;j<6;j++){
          const a=(j+.3)*.241,b=(j+1.3)*.241;
          const xyz=t=>[0,-2.267*sin(t),2.334*cos(t)];
          rod(curve,iris,xyz(a),xyz(b),.019);
        }
      }
      ball(planet,brass,0,-2.266,0,.255,.151,.255,gloss);
      star(planet,0,-2.606,0,.231,gold);
      // Tilted planetary rings, dotted with moving beads of starlight.
      const orbit=move(island,0,-1.088,0);orbit.rotation.z=.218;
      const ring=group(orbit);
      let turn=0;
      const orbitId=secret(orbit,'星环','一颗小行星绕了你一圈。',()=>turn=1);
      for(const r of [3.025,3.167,3.49,3.567]){
        belt(ring,r===3.167?'#fda270':'#ffe6a3',0,0,0,r,r===3.167?.097:.019,gloss);
      }
      const jewels=move(orbit);
      link(jewels,orbitId);
      for(let i=0;i<47;i++){
        const a=i*tau/47,r=i%2?3.562:3.033;
        ball(jewels,i%2?'#ffdea3':cream,r*sin(a),0,r*cos(a),i%7?.038:.096,undefined,undefined,luminous);
      }
      ball(jewels,'#ea7956',3.31,0,0,.337,.337,.337,gloss);
      let orbitAngle=0;
      ticks.push((t,dt,over)=>{
        turn=max(0,turn-dt*.206);
        orbitAngle+=dt*(.135+turn*2.456+(over===orbitId?.33:0));
        jewels.rotation.y=orbitAngle;
      });
      const terrace=group(island,0,-.213,0);
      cyl(terrace,'#e6ad7a',0,.119,0,2.309,.251,.974,64);
      cyl(terrace,cream,0,.252,0,2.293,.106,1,64);
      for(let i=0;i<38;i++){
        const p=group(terrace);p.rotation.y=i*tau/38;
        box(p,brass,0,.282,2.113,.044,.068,.254);
        if(i>4&&i<34){
          rod(p,midnight,[0,.31,2.223],[0,.658,2.223],.028);
          ball(p,brass,0,.653,2.223,.044);
          if(i>5)rod(p,brass,[0,.626,2.223],[-.368,.626,2.193],.027);
        }
      }
      const tower=group(island,-.353,.094,-.245);
      link(tower,light);
      cyl(tower,'#ffda9f',0,.726,0,1.38,1.435,.917,48);
      for(const [y,r,h,c] of [[.112,1.421,.216,midnight],[.248,1.416,.065,brass],[1.41,1.449,.167,midnight],[1.532,1.49,.092,gold]])
        cyl(tower,c,0,y,0,r,h,1,48);
      for(let i=0;i<10;i++){
        const p=group(tower);p.rotation.y=i*tau/10+.056;
        if(i){
          box(p,midnight,0,.805,1.298,.519,.631,.141);
          cyl(p,midnight,0,1.089,1.298,.256,.14).rotation.x=PI/2;
          windowPane(p,0,.961,1.396,.182,true);
          box(p,brass,0,.48,1.376,.63,.088,.17);
        }else{
          box(p,midnight,0,.482,1.349,.862,.987,.161);
          cyl(p,midnight,0,.908,1.352,.428,.159).rotation.x=PI/2;
          for(let j=0;j<4;j++)box(p,iris,0,.195-j*.055,1.469+j*.179,1+j*.117,.093,.194);
          star(p,0,.877,1.456,.199,gold);
          ball(p,gold,.283,.517,1.462,.049);
        }
        const edge=group(p);edge.rotation.y=PI/10;
        box(edge,brass,0,.827,1.308,.135,1.141,.153);
      }
      const turret=move(island,-.353,1.63,-.245);
      let search=0;
      const scope=secret(turret,'天文望远镜','望远镜发现了一阵流星雨。',()=>search=1);
      const dome=shape('cupola',()=>new T.SphereGeometry(1.414,48,28,0,tau,0,PI/2));
      put(turret,dome,aqua,0,.006,0,1,1,1,gloss);
      for(let i=0;i<12;i++){
        const p=group(turret);p.rotation.y=i*tau/12;
        const arc=shape('arc',()=>new T.TorusGeometry(1.421,.032,8,32,PI/2));
        put(p,arc,brass,0,0,0,1,1,1,gloss).rotation.y=-PI/2;
        star(p,.295,.308,1.36,.113,gold);
      }
      cyl(turret,midnight,0,1.416,0,.224,.107);
      cyl(turret,brass,0,1.557,0,.038,.251);
      star(turret,0,1.857,0,.273,'#ffdc5d',gloss);
      const tube=group(turret,0,.586,.787);
      tube.rotation.x=1.045;
      for(const [y,r,h,c] of [[.43,.455,.456,midnight],[.644,.475,.106,gold],[1.106,.318,.928,'#ec9046'],
        [.875,.328,.128,midnight],[1.486,.393,.205,midnight],[1.793,.439,.422,cream],[2.012,.487,.201,brass],
        [2.114,.413,.057,blue],[2.152,.331,.051,'#23629c']])cyl(tube,c,0,y,0,r,h,1,36,gloss);
      ball(tube,'#69f6ff',-.112,2.184,-.096,.102,.027,.081,luminous);
      const comets=[];
      for(let i=0;i<8;i++){
        const p=move(island);
        rod(p,'#fff3be',[0,0,0],[.861,.65,0],.049,.02,luminous);
        star(p,0,0,0,.123,'#ffef9c',luminous);
        comets.push(p);
      }
      ticks.push((t,dt,over)=>{
        search=max(0,search-dt*.251);
        turret.rotation.y=1.454+.143*sin(t*.642)-search*tau;
        tube.rotation.x=1.028+.077*sin(t)+(over===scope?-.108:0);
        comets.forEach((p,i)=>{
          const s=(1-search)*1.9-i*.147;
          p.visible=search>0&&s>0&&s<1;
          if(p.visible){
            p.position.set(4.25-8.556*s,3.248-5.217*s+sin(i)*1.26,1.748+cos(i)*1.358);
            p.scale.setScalar(sin(s*PI));
          }
        });
      });
      cat(.882,.11,1.25,1.176,.456,true);
      const moon=move(island,-2.742,2.146,-.175);
      const crescent=shape('moon',()=>{
        const s=new T.Shape();s.moveTo(.18,.849);
        s.bezierCurveTo(-1.155,.819,-1.041,-1.024,.256,-.792);
        s.quadraticCurveTo(.679,-.698,.795,-.214);
        s.bezierCurveTo(.124,-.758,-.74,.218,.18,.849);
        return new T.ExtrudeGeometry(s,{depth:.177,bevelSize:.057,bevelThickness:.088,bevelSegments:6,curveSegments:40});
      });
      put(moon,crescent,'#ffcf56',0,0,0,1,1,1,gloss);
      star(moon,.376,.3,.026,.221,'#fff4bd',luminous);
      let wish=0;
      const nightSky=secret(moon,'弯月','把一个小愿望挂到月亮上。',()=>wish=1);
      const constellation=move(island,2.373,2.608,-1.175);
      const points=[[-1,.108,0],[-.49,.627,.145],[.024,.28,0],[.638,.359,.073],[.981,-.357,0],[.351,-.56,.06],[.024,.28,0]];
      let connect=true;
      const lines=move(constellation);
      const constellationId=secret(constellation,'星座','星光一颗颗连了起来。',()=>{
        connect=!connect;lines.visible=connect;
        return connect?'星光一颗颗连了起来。':'星星暂时散开了。';
      });
      link(lines,constellationId);
      points.forEach((pt,i)=>{
        if(i>0)rod(lines,'#ffecb3',points[i-1],pt,.016,1,luminous);
        if(i!==6)star(constellation,...pt,i%2?.129:.174,'#ffe583',luminous);
      });
      const lantern=move(island,-.701,.537,-1.941);
      let rise=0;
      secret(lantern,'露台上的星灯','星灯飞上了夜空。',()=>rise=1);
      cyl(lantern,midnight,0,-.182,0,.191,.133);
      cyl(lantern,'#ffe28b',0,.077,0,.147,.43,1,12,luminous);
      cyl(lantern,brass,0,.366,0,.242,.211,.138,10);
      for(const k of [-1,1])rod(lantern,brass,[.146*k,-.18,0],[.146*k,.318,0],.021);
      hoop(lantern,brass,0,.526,0,.093,.02);
      ticks.push((t,dt,over)=>{
        wish=max(0,wish-dt*.331);rise=max(0,rise-dt*.22);
        moon.rotation.z=.121*sin(t*.947)+wish*tau;
        moon.rotation.y=.49;
        moon.position.y=2.157+.092*sin(t)+(over===nightSky?.1:0);
        constellation.rotation.z=.089*sin(t*.81);
        constellation.scale.setScalar(over===constellationId?1.1:1);
        lantern.position.y=.537+sin(rise*PI)*2.953;
      });
      cloud(2.368,-2.492,-.281,.858,true);
      cloud(-2.655,.378,-1.631,.867,true);
    }
    if(name==='garden')garden();
    if(name==='mail')postOffice();
    if(name==='space')observatory();
    batch(island);
    const [focus,span,angle,pitch]=view;
    return {scene,island,actions,ticks,focus,span,angle,pitch};
  }
  window.makeQingyuWorld=create;
  window.qingyuClay={group,put,ball,box,bar,cyl,belt,rod,polygon,star,batch,seed,pearl,block,rect,clay,gloss,luminous};
})();
