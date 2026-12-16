// The near garden shares a sun, a breeze and a projected pattern of moving shade.
(() => {
  const T=window.THREE;
  if(!T)return;
  const {sin,cos,PI}=Math;
  // Both reflected and transmitted light use the shadowed incident radiance.
  const leafBRDF=T.ShaderChunk.lights_lambert_pars_fragment.replace(
    'vec3 irradiance = dotNL * directLight.color;',`
    float through = max(0.,-dot(geometryNormal,directLight.direction));
    float rim = pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.);
    vec3 halfVec = normalize(directLight.direction+geometryViewDir);
    float sheen = pow(saturate(dot(geometryNormal,halfVec)),19.);
    vec3 irradiance = directLight.color * (
        vec3(.11+.96*dotNL)+vec3(.53,.63,.37)*through
        +vec3(.25,.23,.105)*rim*(through+.22)+vec3(.035,.038,.024)*sheen);
  `);
  function lightGarden(clock,night,noise,lanterns,dusk){
    return function light(mat,{thin=true,cast=true}={}){
      const setup=mat.onBeforeCompile, key=mat.customProgramCacheKey();
      mat.customProgramCacheKey=()=>`${key}-boughs-${thin}`;
      mat.userData.sunCaster=cast;
      mat.onBeforeCompile=(s,renderer)=>{
        setup.call(mat,s,renderer);
        Object.assign(s.uniforms,{evening:dusk,leafClock:clock,afterglow:night,leafNoise:{value:noise},lampTimes:lanterns});
        s.vertexShader='varying vec3 canopyPoint;\n'+s.vertexShader.replace('#include <project_vertex>',`
          vec4 sprout=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            sprout=instanceMatrix*sprout;
          #endif
          canopyPoint=(modelMatrix*sprout).xyz;
          #include <project_vertex>`);
        if(thin)s.fragmentShader=s.fragmentShader.replace('#include <lights_lambert_pars_fragment>',leafBRDF);
        s.fragmentShader=`varying vec3 canopyPoint;
          uniform sampler2D leafNoise;
          uniform vec2 lampTimes;
          uniform float leafClock,afterglow,evening;
          float pool(vec3 q){return 1./(1.+dot(q,q));}\n`+s.fragmentShader.replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          vec2 under=canopyPoint.xz+canopyPoint.y*vec2(-.652,.957);
          float breeze=.07*sin(leafClock*1.23+under.y*.85)+.024*sin(leafClock*2.33+under.x);
          vec2 gap=texture2D(leafNoise,under*.042+vec2(.021*breeze,.001*leafClock)).rg;
          float fringe=texture2D(leafNoise,(under+vec2(breeze,.2*breeze))*.169).b;
          float openSky=smoothstep(.36,.65,gap.x*.54+gap.y*.22+fringe*.24);
          float canopy=smoothstep(-4.,4.,canopyPoint.z)*(1.-smoothstep(3.4,8.7,canopyPoint.y));
          float sunPatch=mix(1.,.36+1.32*openSky,canopy*(1.-afterglow*.68));
          reflectedLight.directDiffuse*=sunPatch*(.82+.29*fringe);
          reflectedLight.indirectDiffuse*=mix(vec3(.76,.88,1.07),vec3(.47,.52,.89),afterglow);
          reflectedLight.indirectDiffuse*=1.-canopy*.29*(1.-openSky);
          // Reflect the nearest deck or bridge light. The pulse travels in
          // the same direction, at the same rate, as the visible lanterns.
          float lighting=afterglow+.52*evening;
          vec3 p=canopyPoint;
          vec3 bank=vec3(abs(p.x),p.yz);
          if(lighting>.002){
            vec3 delta=p-vec3(p.x<0.?-8.68:7.86,4.3,-2.53);
            vec3 willow=p-(p.x<0.?vec3(-8.1,4.2,6.79):vec3(6.28,4.8,10.87));
            vec3 upper=p-(p.x<0.?vec3(-8.15,5.2,15.8):vec3(9.3,4.9,15.8));
            vec3 warmest=p-vec3(11.79,3.17,8.6);
            float wash=pool(delta*.78)+pool(willow*.74)+pool(upper*.82)+pool(warmest*.76);
            float pathLight=pool((bank-vec3(1.34,1.65,4.34))*1.55)+pool((bank-vec3(1.57,1.67,6.87))*1.54)+pool((bank-vec3(4.21,2.33,7.42))*1.46);
            float beam=mix(.34,1.,smoothstep(1.2,3.9,p.y));
            float tintLight=lighting*(wash*beam*(.26+.73*fringe+.61*openSky)*(.42+.58*smoothstep(.17,.78,gap.g+.16*fringe))+pathLight*.71);
            reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(2.02,.773,.28)*tintLight;
            reflectedLight.indirectDiffuse+=lighting*diffuseColor.rgb*vec3(.043,.032,.077)*smoothstep(1.5,5.,p.y);
          }
          float pierIndex=clamp(floor((1.275-bank.z)/4.056+.5),0.,4.);
          vec3 pierDelta=bank-vec3(1.73,2.33,1.275-4.056*pierIndex);
          vec3 archDelta=bank-vec3(3.9,2.51,9.91);
          archDelta.z=abs(archDelta.z)-.537;
          vec2 dist2=vec2(dot(pierDelta,pierDelta),dot(archDelta,archDelta));
          vec2 age=leafClock-lampTimes-vec2((pierIndex+step(0.,canopyPoint.x)*5.)*.294,1.053);
          vec2 pulse=smoothstep(vec2(-.26,0.),vec2(.0,.20),age)*(1.-smoothstep(vec2(.05,.72),vec2(.55,3.37),age));
          vec2 glow=(.085+afterglow*.93+1.17*pulse)*max(vec2(0.),1.-dist2*.089)/(1.+dist2*1.13);
          reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(2.1,.93,.27)*(glow.x+glow.y);
        `);
      };
      return mat;
    };
  }
  // A single-channel contact map holds the soft shadow at each planted base.
  // It is filled once, before the first frame. Wind affects only the tips.
  function contactMap(){
    const size=1024, texels=new Uint8Array(size*size);
    const texture=new T.DataTexture(texels,size,size,T.RedFormat);
    texture.magFilter=T.LinearFilter;
    texture.minFilter=T.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;
    texture.needsUpdate=true;
    function plant(x,z,r,strength){
      const u=(x+16)*32-.5,v=(z+8)*32-.5,d=r*32;
      const x0=Math.max(0,Math.ceil(u-d)),x1=Math.min(size-1,Math.floor(u+d));
      const z0=Math.max(0,Math.ceil(v-d)),z1=Math.min(size-1,Math.floor(v+d));
      for(let i=z0;i<=z1;i++)for(let j=x0;j<=x1;j++){
        const f=1-((i-v)**2+(j-u)**2)/(d*d);
        if(f<=0)continue;
        const k=i*size+j;
        texels[k]+=(255-texels[k])*strength*f*f*f;
      }
    }
    function apply(mat){
      mat.onBeforeCompile=s=>{
        s.uniforms.roots={value:texture};
        s.fragmentShader='uniform sampler2D roots;\n'+s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 lawn=(canopyPoint.xz+vec2(16.,8.))/32.;
          vec2 border=min(lawn,1.-lawn);
          float contact=texture2D(roots,lawn).r*smoothstep(0.,.04,min(border.x,border.y));
          diffuseColor.rgb*=1.-vec3(.79,.69,.49)*contact;
        `);
      };
    }
    return {plant,apply};
  }
  // Each variety is one shared mesh. The centre fold, curled edges and veins
  // stay attached to the petal when a gust bends the stalk.
  function wildflower(kind,near){
    const xyz=[],rgb=[],uv=[],indices=[];
    const [count,base,edge,radius]=[
      [9,0xffb075,0xfffdf1,.118],[11,0xe45522,0xffc536,.107],[8,0xb12448,0xff8881,.128]
    ][kind];
    const vec=(...a)=>new T.Vector3(...a),color=c=>new T.Color(c);
    const vertex=(p,c,u=0,v=-1)=>{
      xyz.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b);uv.push(u,v);
      return xyz.length/3-1;
    };
    function grid(rows,cols,point){
      const start=xyz.length/3;
      for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
        const k=point(i/rows,j/cols);
        if(k>start&&i&&j)indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
      }
    }
    const stalk=t=>vec(.091*t*t-.038*sin(PI*t),.88*t-.05,.042*sin(t*PI*1.47));
    grid(near?6:3,near?5:3,(t,f)=>{
      const a=f*2*PI,w=.011-.005*t;
      return vertex(stalk(t).add(vec(w*cos(a),0,w*sin(a))),color(0x517736).lerp(color(0xadc557),t));
    });
    for(let i=0;i<7;i++){
      const a=i*2.397+kind,t=.21+.096*i,l=.31-.018*i;
      grid(near?5:3,2,(f,s)=>{
        const u=2*s-1,breadth=sin(PI*f)**.82;
        const w=l*.214*breadth*u,reach=l*f;
        const y=l*(.68*f+.21*sin(PI*f)+.09*breadth*(1-u*u));
        const p=stalk(t).add(vec(reach*cos(a)-w*sin(a),y,reach*sin(a)+w*cos(a)));
        const c=color(0x245544).lerp(color(i%2?0xaccf57:0x7bbe6a),.13+.72*f+.15*t);
        return vertex(p,c.multiplyScalar(1.09-.14*u),u,f+2);
      });
    }
    const head=stalk(1),tilt=.39+kind*.121;
    const orient=(x,y,z)=>vec(x,y*cos(tilt)-z*sin(tilt),y*sin(tilt)+z*cos(tilt)).multiplyScalar(radius).add(head);
    for(let i=0;i<count;i++){
      const a=i*2*PI/count+.027*sin(12.73*i),reach=.98+.11*cos(i*15.7);
      const curl=.19+.11*sin(i*2.4)+.075*kind;
      grid(near?6:3,near?4:2,(f,s)=>{
        const u=s*2-1,b=sin(PI*f)**.48;
        const x=.12+reach*(.85*f+.017*(1-u*u)*b);
        const z=(u*(.04+.48*b)*(.58+.51*f)*8/count+.08*sin(f*PI));
        const y=curl*f*f+.097*b*u*u+.064*b+.042*sin(a*6.2)*u+.046*(i%2);
        const p=orient(x*cos(a)-z*sin(a),y,x*sin(a)+z*cos(a));
        const c=color(base).lerp(color(edge),Math.min(1,f*1.31)).multiplyScalar(.82+.21*f+.07*u);
        return vertex(p,c,u,f);
      });
    }
    grid(near?4:2,near?12:7,(t,s)=>{
      const a=s*2*PI,r=.315*cos(t*1.55);
      return vertex(orient(r*cos(a),.015+.22*sin(t*1.55),r*sin(a)),color(0xba4718).lerp(color(0xffdf50),t));
    });
    for(let i=0;near&&i<21;i++){
      const r=.27*Math.sqrt(i/21),a=i*2.4,h=.224-r*r*1.54;
      const x=r*cos(a),z=r*sin(a);
      const tip=vertex(orient(x,h+.053,z),color(i%3?0xffdd55:0xfff2a4));
      for(let j=0;j<4;j++){
        const b=j*PI/2;
        vertex(orient(x+.048*cos(b),h-.028,z+.048*sin(b)),color(0xf08a11));
        indices.push(tip,tip+1+j,tip+1+(j+1)%4);
      }
    }
    const geo=new T.BufferGeometry();
    for(const [name,data,size] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])
      geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
    geo.setIndex(indices);geo.computeVertexNormals();
    return geo;
  }
  function flowerBed(light,clock,patch,surface,roots){
    const close=[0,1,2].map(k=>wildflower(k,true));
    const mid=[0,1,2].map(k=>wildflower(k,false));
    const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    mat.name='garden-cosmos';
    mat.onBeforeCompile=s=>{
      s.uniforms.bloomTime=clock;
      s.vertexShader='uniform float bloomTime; varying vec2 veins;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        veins=uv;
        vec2 foot=instanceMatrix[3].xz;
        float wind=bloomTime*1.43+dot(foot,vec2(.85,-.76));
        float bend=max(position.y,0.);
        transformed.x+=bend*bend*(.121*sin(wind)+.042*sin(2.383*bloomTime+foot.y));
        transformed.z+=bend*bend*.056*cos(wind*1.15);
        transformed.y-=bend*.021*sin(wind)*sin(wind);
      `);
      s.fragmentShader='varying vec2 veins;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float u=abs(veins.x), v=veins.y;
        if(v>1.5){
          float midrib=1.-smoothstep(.0,.09,u);
          float rib=sin(v*44.-u*6.-u*u*1.8);
          diffuseColor.rgb*=.88+.36*midrib+.12*rib;
        }else if(v>=0.){
          float stria=cos(veins.x*16.+v*.97)*cos(veins.x*5.);
          float grain=cos(veins.x*39.+v*2.7);
          diffuseColor.rgb*=.92+(.19*stria+.047*grain)*(1.-v)+.18*u*u+.12*smoothstep(.8,1.,v);
        }
      `);
    };
    light(mat);
    // Stable scatter independent of the coastline's seed.
    let state=114879;
    const rand=()=> (state=Math.imul(state,1664525)+1013904223>>>0)/4294967296;
    return (x,z,height,kind,yaw)=>{
      const count=2+Math.floor(rand()*3);
      for(let j=0;j<count;j++){
        const a=2.4*j+rand(),d=height*(.09+.34*rand());
        const u=x+cos(a)*d,v=z+sin(a)*d;
        const h=height*(.52+.48*rand());
        if(v<4.23&&Math.abs(u)<1.97)continue;
        roots.plant(u,v,h*.42,.48);
        const shapes=u*u+v*v<40?close:mid;
        const flower=window.qingyuClay.put(patch(u,v),shapes[kind],rand()<.5?'#fff4e7':'#ffe4ea',
          u,surface(u,v),v,h,h,h,mat);
        flower.rotation.set(rand()*.54-.14,yaw+rand()*2.47-1.235,rand()*.54-.27,'YXZ');
      }
    };
  }
  // Branches point along local +Z. Each blade has a ridge down the middle
  // and an independent fold so the two faces catch different amounts of sun.
  function shoots(light,clock){
    const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    mat.onBeforeCompile=s=>{
      s.uniforms.branchTime=clock;
      s.vertexShader='uniform float branchTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 root=instanceMatrix[3].xyz;
        float phase=dot(root,vec3(.96,.72,.34));
        float flutter=sin(phase+1.67*branchTime)+.35*cos(root.z+2.59*branchTime);
        transformed.y+=.028*flutter*position.z;
        transformed.x+=.022*flutter*position.z*position.z;
      `);
    };
    light(mat);
    function plume(pine){
      const xyz=[],rgb=[],idx=[];
      const vec=(...v)=>new T.Vector3(...v);
      const vertex=(p,c,f)=>{
        xyz.push(p.x,p.y,p.z);rgb.push(c.r*f,c.g*f,c.b*f);
      };
      function leaf(p,dir,w,c){
        const across=vec(dir.z,.22*dir.x,-dir.x).normalize().multiplyScalar(w);
        const m=p.clone().addScaledVector(dir,.47),k=xyz.length/3;
        vertex(p,c,.48);
        vertex(m.clone().sub(across),c,.93);
        vertex(m.clone().add(vec(0,w*.57,0)),c,1.16);
        vertex(m.clone().add(across),c,.77);
        vertex(p.clone().add(dir),c,1.31);
        for(const j of [0,1,2,0,2,3,1,4,2,2,4,3])idx.push(k+j);
      }
      const dark=new T.Color(pine?0x225849:0x24624b),light=new T.Color(pine?0x92bc61:0xb2d76c);
      if(pine){
        for(let i=0;i<28;i++){
          const t=i/28,side=i%2?1:-1;
          const a=i*2.4,r=(.29+.067*sin(i*4.67))*(1-.71*t);
          const axis=vec(0,.12*t*t-.114*sin(PI*t),t*.88);
          const dir=vec(side*r,.082+.13*cos(a),r*.89);
          leaf(axis,dir,.085,dark);
          for(let j=0;j<8;j++){
            const f=j/8,at=axis.clone().addScaledVector(dir,f);
            const reach=(.68+.32*(1-f))*(1-.36*t);
            const tip=vec((dir.x*.41+.102*sin(j*2.4))*reach,
              (.19+.086*cos(a+j*2.4))*reach,.18*reach);
            const c=dark.clone().lerp(light,.21+.45*t+.23*f+.15*sin(a+j));
            leaf(at,tip,.041*reach,c);
          }
        }
      }else{
        // Alternate pairs of oval blades share a twig, even at the silhouette.
        const bark=new T.Color(0x765737);
        for(let j=0;j<19;j++){
          const a=j*2.4+.23*sin(j*31),r=.406*Math.sqrt((j+.7)/19);
          const branch=vec(r*cos(a),.79*r*sin(a),.34*Math.sqrt(1-r*r*4)+.047*cos(2.73*j));
          const origin=vec(0,0,-.058);
          leaf(origin,branch,.008,bark);
          for(let n=0;n<6;n++){
            const p=origin.clone().addScaledVector(branch,.61+.077*n);
            const b=a+(n%2?-1:1)*(.61+.34*cos(j+n)),len=.09+.023*sin(j*14.7+n);
            const dir=vec(cos(b),.79*sin(b)-.29,.52+.31*cos(n*2.4+j)).multiplyScalar(len);
            const side=vec(-sin(b),cos(b),.52*cos(1.76*j+n)).multiplyScalar(len*.29);
            const c=dark.clone().lerp(light,.42+.63*p.y+.24*sin(4.28*j+n)+n*.034);
            const k=xyz.length/3;
            vertex(p,c,.58);
            for(const f of [.36,.68]){
              const q=p.clone().addScaledVector(dir,f);
              vertex(q.clone().sub(side),c,.87+.18*f);
              vertex(q.clone().add(vec(0,len*.11,len*.13)),c,1.1+.19*f);
              vertex(q.clone().add(side),c,.71+.24*f);
            }
            vertex(p.add(dir),c,1.19);
            for(const l of [0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6])idx.push(k+l);
          }
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setIndex(idx);g.computeVertexNormals();
      return g;
    }
    const pine=plume(true),broad=plume(false);
    return {mat,pine,broad};
  }
  // An indented tip, a curved rim and a shallow crease catch the light as
  // each blossom tumbles. Both the pier and the cherry trees use this shape.
  function petal(){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute([
      0,0,-1, -.45,.17,-.54, -.66,.29,.14, -.58,.34,.71, -.24,.26,1,
      0,.16,.78, .24,.28,1, .58,.41,.71, .66,.31,.14, .45,.19,-.54, 0,-.08,.07
    ],3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(
      [0xff9578,0xffd7c1,0xffede2,0xfffaf4,0xffffff,0xffe2d7,0xffffff,0xfffaf4,0xffede2,0xffd7c1,0xffc0ae]
        .flatMap(c=>new T.Color(c).toArray()),3));
    geometry.setIndex(Array.from({length:10},(_,j)=>[10,j,(j+1)%10]).flat());
    geometry.computeVertexNormals();
    return geometry;
  }
  window.qingyuGarden={lightGarden,contactMap,flowerBed,shoots,petal};
})();
