(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const home=$('#home'),hero=$('.hero'),atlas=$('#atlas'),canvas=$('#world');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {sin,cos,PI,min,max,exp}=Math;
  const clamp=(x,a,b)=>min(b,max(a,x));
  const shades=['#f97553','#ffb02a','#ff8b69','#f56b4d','#f49630','#f99997','#ffc351','#ef826c','#ffac35'];
  const sprig=(n)=>`<svg viewBox="0 0 46 48" aria-hidden="true" class="sprig" style="--petal:${shades[n%9]}">
    <path fill="none" stroke="#6a9c51" stroke-width="2.6" stroke-linecap="round" d="M22 47q-4-12 2-27"/>
    <path fill="#7baf54" d="M21 41Q7 41 5 29q15 1 16 12M21 36q3-12 18-11Q36 37 21 36"/>
    <g fill="var(--petal)">${Array.from({length:5+n%3},(_,i)=>`<ellipse cx="24" cy="8" rx="5.3" ry="8.1" transform="rotate(${360*i/(5+n%3)} 24 16)"/>`).join('')}
    <circle cx="24" cy="16" r="5.2" fill="#fff5c0"/></g></svg>`;
  // The same motif grows by one stem per answered question, without
  // interpreting the answers or making the garden depend on their scores.
  const garden=document.createElement('div');
  garden.className='paper-garden';garden.ariaHidden='true';
  garden.innerHTML=Array.from({length:9},(_,i)=>sprig(i)).join('');
  $('#questionnaire .flow-card').prepend(garden);
  const dots=$('#phq-dots');
  const refresh=()=>Array.from(garden.children).forEach((el,i)=>{
    el.classList.toggle('open',!!dots.children[i]?.classList.contains('done'));
    el.classList.toggle('here',dots.children[i]?.hasAttribute('aria-current')||false);
  });
  new MutationObserver(refresh).observe(dots,{subtree:true,childList:true,attributes:true});
  refresh();
  const prompt=$('.interview-question');
  const route=document.createElement('div');route.className='paper-route';route.ariaHidden='true';
  route.innerHTML=`<svg viewBox="0 0 420 76" preserveAspectRatio="xMidYMax slice">
    <path fill="#ffdfac" d="M0 31Q50 69 142 51T290 43T420 15V80H0Z"/>
    <path fill="#ffbe81" d="M0 56Q85 18 202 60Q250 83 343 52T420 53V80H0Z"/>
    <path fill="#ff9769" d="M0 59Q110 93 251 57Q360 35 420 64V80H0Z"/>
    <path fill="none" stroke="#e28d45" stroke-width="1.7" stroke-dasharray="2 7" stroke-linecap="round" d="M12 30Q104 -6 210 29T404 24"/>
    <g class="paper-plane"><path fill="#e96437" d="M-21 -5L20 -11L-1 10L-7 3L-14 7L-12 1Z"/><path fill="#fff" d="M-12 1L19 -11L-7 3L-14 7Z"/></g></svg>`;
  prompt.append(route);
  const fly=()=>{
    const n=Number(prompt.dataset.question)||0;
    const k=clamp(n/12,0,1);
    route.style.setProperty('--leg',`${33+352*k}px`);
    route.style.setProperty('--alt',`${26-10*sin(k*2*PI)}px`);
    route.style.setProperty('--sky-hue',`${n*8}deg`);
  };
  new MutationObserver(fly).observe(prompt,{attributes:true,attributeFilter:['data-question']});fly();

  // Suppress dragging on illustrations and controls, leaving all form fields
  // and readable content outside the stage available for normal selection.
  document.addEventListener('dragstart',e=>{
    if(e.target.closest('img,.hero,.observatory,button,.topbar'))e.preventDefault();
  });
  for(const img of document.images)img.draggable=false;
  $('#go-mood').onclick=()=>{
    $('#how').scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
    $('#weather button').focus({preventScroll:true});
  };
  const T=window.THREE;
  const pages={home:'.hero',prep:'#prep',progress:'#progress'};
  const label=$('.find-label'),feedback=$('.discovery'),expand=$('#expand-view');
  const focusView=document.createElement('dialog');
  focusView.id='focus-view';focusView.ariaLabel='沉浸看海';document.body.append(focusView);
  let renderer,landscape,host,frame=0,visible=true,enabled=false,lastPage='';
  function fallback(){
    enabled=false;
    if(focusView.open)immerse(false);
    atlas.hidden=true;home.dataset.world='bay';
    document.body.classList.remove('exploring','has-atlas');
  }
  if(!T||!window.createCoast)return fallback();
  const camera=new T.PerspectiveCamera(62,1,.045,420);
  const pointers=new Map(),found=new Set(),ray=new T.Raycaster(),uv=new T.Vector2();
  const point=new T.Vector3(),sphere=new T.Sphere(),water=new T.Plane(new T.Vector3(0,1,0),0);
  const lower=new T.Vector3(),upper=new T.Vector3();
  const origin=new T.Vector3(0,2.71,0);
  camera.position.copy(origin);
  camera.rotation.order='YXZ';
  const MAX_ZOOM=2.6;
  let yaw=0,pitch=0,zoom=1,targetX=0,targetY=0,targetZ=1;
  let elapsed=0,last=0,tipTimer,hovering=null,over=null,lastHover=0;
  let dragged=false,pinch=0,spin=0,base=62,w=0,h=0,restoreScroll=0;
  let obscured=false,walk;
  function request(){
    if(enabled&&host&&visible&&!frame&&!document.hidden&&!obscured)frame=requestAnimationFrame(draw);
  }
  function clearHover(){
    over=null;hovering=null;label.hidden=true;canvas.classList.remove('pointing');
  }
  function reset(snap=false){
    walk?.home();
    const mobile=w/h<1;
    const angles={home:[mobile?-.117:.172,mobile?.178:.054,1],prep:[.415,.249,1.16],progress:[.857,.29,1.181]};
    [targetX,targetY,targetZ]=angles[lastPage]||angles.home;
    if(mobile&&lastPage!=='home'){targetX-=.17;targetY-=.16;targetZ=1}
    if(snap||reduced.matches){yaw=targetX;pitch=targetY;zoom=targetZ}
    else targetX+=Math.round((yaw-targetX)/(PI*2))*PI*2;
    spin=0;clearHover();request();
  }
  function size(){
    if(!host||!enabled)return;
    const portrait=w<h;
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=min(max(devicePixelRatio,1),1.75,Math.sqrt(2700000/(w*h)));
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
    base=clamp(62*Math.pow(1.68*h/w,.32),49,88);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    if(portrait!==(w<h)&&!focusView.open)reset(true);
    request();
  }
  function notice(text){
    if(focusView.open)return;
    feedback.textContent=text;feedback.classList.add('show');
    clearTimeout(tipTimer);tipTimer=setTimeout(()=>feedback.classList.remove('show'),2550);
  }
  function stop(){
    walk?.stop();
    for(const id of pointers.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    pointers.clear();pinch=0;dragged=false;spin=0;clearHover();
    document.documentElement.classList.remove('turning');
  }
  function immerse(on){
    stop();feedback.classList.remove('show');
    if(on){
      restoreScroll=scrollY;
      focusView.prepend(atlas);focusView.showModal();
      canvas.focus({preventScroll:true});
    }else{
      focusView.close();host?.prepend(atlas);reset(true);
    }
    document.body.classList.toggle('exploring',on);
    if(!on)window.scrollTo({top:restoreScroll,behavior:'instant'});
    expand.setAttribute('aria-pressed',String(on));
    expand.ariaLabel=on?'返回首页界面':'沉浸看海';
    expand.querySelector('path').setAttribute('d',on?'M3 9Q12 21 21 9M5 11l-2 4m6-1-1 4m7-4 1 4m3-7 2 4':'M2 12Q12-3 22 12Q12 27 2 12Z');
    size();
  }
  // After a pinch the browser can suppress the next synthesized click.
  // Accept a short tap directly, suppressing only its duplicate click.
  let tapStart=null,tappedAt=-Infinity;
  expand.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch')tapStart=e;
  });
  expand.addEventListener('pointercancel',()=>tapStart=null);
  expand.addEventListener('pointerup',e=>{
    if(!tapStart||e.pointerId!==tapStart.pointerId)return;
    const start=tapStart;tapStart=null;
    if(Math.hypot(start.clientX-e.clientX,start.clientY-e.clientY)>12)return;
    tappedAt=e.timeStamp;immerse(!focusView.open);
  });
  expand.onclick=e=>{
    if(!e.detail||e.timeStamp-tappedAt>580)immerse(!focusView.open);
  };
  focusView.oncancel=e=>{e.preventDefault();immerse(false)};
  $('#reset-view').onclick=()=>reset();
  function aim(s){
    walk?.cancel();
    const v=s.o.getWorldPosition(point).sub(origin);
    targetX=Math.atan2(-v.x,-v.z);
    targetX+=Math.round((yaw-targetX)/(2*PI))*2*PI;
    targetY=Math.atan2(v.y,Math.hypot(v.x,v.z));
    if(focusView.open)targetZ=clamp(.68*v.length()*Math.tan(base*PI/360)/(s.halfSpan? s.halfSpan/camera.aspect : s.r+(s.halfHeight||0)),1,MAX_ZOOM);
    spin=0;request();
  }
  const count=()=>$('#find-secret b').textContent=`${found.size}/${new Set(landscape.spots.filter(o=>o.enabled!==false).map(o=>o.label)).size}`;
  let clue=0;
  $('#find-secret').onclick=()=>{
    const next=landscape.spots.filter(s=>s.enabled!==false&&!found.has(s.label));
    const s=next.length?next[clue++%next.length]:landscape.islands[clue++%3];
    aim(s);notice(`试着点一点「${s.label}」`);
  };
  function setRay(x,y){
    const r=canvas.getBoundingClientRect();
    uv.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);
    ray.setFromCamera(uv,camera);
  }
  function pick(x,y,exact=false){
    setRay(x,y);
    let best=null,nearest=Infinity;
    for(const s of landscape.spots){
      if(s.enabled===false)continue;
      s.o.getWorldPosition(sphere.center);sphere.radius=s.r;
      if(s.arch){
        if(ray.ray.direction.z<=0)continue;
        ray.ray.at((sphere.center.z-origin.z)/ray.ray.direction.z,point);
        if(Math.abs(point.x)>s.halfSpan)continue;
        const dy=point.y-s.arch(point.x);
        if(dy<-.32||dy>(Math.abs(point.x)>3.68?.93:.57))continue;
      }else if(s.halfHeight){
        lower.copy(sphere.center).y-=s.halfHeight;
        upper.copy(sphere.center).y+=s.halfHeight;
        if(ray.ray.distanceSqToSegment(lower,upper,point)>s.r*s.r)continue;
      }else if(!ray.ray.intersectSphere(sphere,point))continue;
      const d=point.distanceToSquared(origin);
      if(d<nearest){nearest=d;best=s}
    }
    if(best?.model){
      best.hit=0;
      if(exact||zoom>1.65){
        const item=ray.intersectObject(best.model.island,true).find(i=>i.object.parent.visible);
        best.hit=item?.object.userData.keys[item.instanceId]||0;
      }
    }
    return best;
  }
  function interact(s){
    if(!s){
      if(ray.ray.intersectPlane(water,point)){
        landscape.ripple.value.set(point.x,point.z,elapsed);
        request();
      }
      return;
    }
    found.add(s.label);count();
    if(s.model){
      const egg=s.model.actions.get(s.hit)||s.model.actions.get({garden:2,mail:1,space:3}[s.id]);
      if(egg){
        const reply=egg.callback();
        notice(typeof reply==='string'?reply:egg.text);
      }
      if(focusView.open&&targetZ<1.85)aim(s);
    }else notice(s.action());
    request();
  }
  function hover(x,y){
    over=pick(x,y);
    canvas.classList.toggle('pointing',!!over);
    label.hidden=!over||focusView.open;
    if(!label.hidden){
      label.textContent=(over.model?.actions.get(over.hit)?.title||over.label)+'  ✦';
      const r=canvas.getBoundingClientRect();
      label.style.left=clamp(x-r.left,81,w-81)+'px';label.style.top=max(47,y-r.top-14)+'px';
    }
  }
  const distance=()=>{
    const [a,b]=pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  };
  function begin(e){
    if(!enabled||e.button!==0||pointers.size>=2)return;
    if(e.pointerType==='mouse'){
      e.preventDefault();canvas.focus({preventScroll:true});
      if(!getSelection().isCollapsed)getSelection().removeAllRanges();
    }
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,at:e.timeStamp});
    clearHover();spin=0;
    if(pointers.size===2){dragged=true;pinch=distance()}
    document.documentElement.classList.add('turning');
  }
  canvas.addEventListener('pointerdown',begin);
  hero.addEventListener('pointerdown',e=>{
    if(host===hero&&!e.target.closest('#atlas,button,a,input,textarea'))begin(e);
  });
  function magnify(factor,x,y){
    const z=clamp(targetZ*factor,.75,MAX_ZOOM);
    if(x!==undefined){
      const r=canvas.getBoundingClientRect();
      const f=Math.tan(base*PI/360);
      const u=(2*(x-r.left)/r.width-1)*camera.aspect*f,v=(1-2*(y-r.top)/r.height)*f;
      targetX-=(Math.atan(u/targetZ)-Math.atan(u/z))/max(.48,cos(targetY));
      targetY=clamp(targetY+Math.atan(v/targetZ)-Math.atan(v/z),-1.54,1.54);
    }
    targetZ=z;spin=0;clearHover();request();
  }
  canvas.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if(!p){
      if(!pointers.size&&e.pointerType==='mouse'&&!e.buttons){hovering=e;request()}
      return;
    }
    if(Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>5)dragged=true;
    const dx=e.clientX-p.x,dy=e.clientY-p.y,dt=max(9,e.timeStamp-p.at);
    p.x=e.clientX;p.y=e.clientY;p.at=e.timeStamp;
    if(pointers.size===2){
      const d=distance();
      if(pinch>2&&focusView.open)magnify(d/pinch);
      pinch=d;
    }else if(dragged){
      // Lock a normal touch gesture once, before the browser takes over
      // a vertical scroll. Only immersive mode follows both axes.
      const horizontal=e.pointerType==='touch'&&!focusView.open;
      if(horizontal){
        if(p.pan===undefined)p.pan=Math.abs(p.x-p.sx)>Math.abs(p.y-p.sy);
        if(!p.pan)return;
      }
      walk.cancel();
      const gain=base*PI/180/h*1.39/zoom;
      targetX+=dx*gain;
      if(!horizontal)targetY=clamp(targetY+dy*gain,-1.54,1.54);
      spin=reduced.matches?0:clamp(dx*gain*1000/dt,-1.72,1.72);
    }
    request();
  });
  canvas.addEventListener('pointerleave',clearHover);
  function end(e){
    const p=pointers.get(e.pointerId);
    if(!p)return;
    pointers.delete(e.pointerId);
    if(e.type!=='pointerup'||e.timeStamp-p.at>90)spin=0;
    if(!pointers.size){
      document.documentElement.classList.remove('turning');
      if(e.type==='pointerup'&&!dragged&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<6)
        interact(pick(e.clientX,e.clientY,true));
      dragged=false;
    }
    request();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,end);
  window.addEventListener('blur',stop);
  // Outside the immersive dialog a wheel event always belongs to the page.
  focusView.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||!focusView.open)return;
    e.preventDefault();
    const delta=e.deltaY*(e.deltaMode===1?17:e.deltaMode===2?h:1);
    magnify(exp(-clamp(delta,-300,300)*.00167),e.clientX,e.clientY);
  },{passive:false});
  canvas.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key.startsWith("Arrow"))walk?.cancel();
    switch(e.key){
      case 'ArrowLeft':targetX+=.24/zoom;break;
      case 'ArrowRight':targetX-=.24/zoom;break;
      case 'ArrowUp':targetY=min(1.54,targetY+.16/zoom);break;
      case 'ArrowDown':targetY=max(-1.54,targetY-.16/zoom);break;
      case '+':case '=':if(focusView.open)magnify(1.18);break;
      case '-':if(focusView.open)magnify(.84);break;
      case 'Home':case '0':reset();break;
      case 'Enter':{
        const s=landscape.spots.find(o=>o.enabled!==false&&!found.has(o.label))||landscape.islands[0];aim(s);interact(s);break;
      }
      default:return;
    }
    e.preventDefault();request();
  });
  function draw(now){
    frame=0;
    if(!host||!visible||obscured||document.hidden||!enabled||!w||!h)return;
    const dt=min(.079,max(.001,(now-last)/1000));last=now;
    if(!pointers.size&&Math.abs(spin)>.008){targetX+=spin*dt;spin*=exp(-dt*7)}
    const moving=walk?.step(dt);camera.position.copy(origin);
    const damp=reduced.matches?1:1-exp(-dt*(pointers.size?22:10));
    yaw+=(targetX-yaw)*damp;pitch+=(targetY-pitch)*damp;zoom+=(targetZ-zoom)*damp;
    if(!reduced.matches)elapsed+=dt;
    camera.fov=base;camera.zoom=zoom;camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    if(hovering&&now-lastHover>82){hover(hovering.clientX,hovering.clientY);lastHover=now;hovering=null}
    const changing=landscape.hours.tick(camera);
    landscape.update(elapsed,reduced.matches?0:dt,over);
    if(landscape.scene.userData.tide)landscape.scene.userData.tide.draw(renderer,camera,elapsed);else renderer.render(landscape.scene,camera);
    if(!reduced.matches||hovering||moving||changing)request();
  }
  function mount(){
    if(!enabled)return;
    const page=document.body.dataset.page;
    if(page===lastPage)return;
    lastPage=page;
    if(focusView.open)immerse(false);
    stop();
    host=pages[page]?$(pages[page]):null;atlas.hidden=!host;
    document.body.classList.toggle('has-atlas',!!host);
    if(!host)return;
    host.prepend(atlas);visible=true;home.dataset.world='coast';
    feedback.classList.remove('show');
    landscape.season(page);size();reset(true);
  }
  try{
    const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
    if(!context)return fallback();
    renderer=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.08;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    landscape=window.createCoast(request);
    const scene=landscape.scene;
    walk=window.pierWalk({atlas,canvas,focusView,request,reset,origin,reduced,scene,heading:()=>yaw,
      place:id=>landscape.islands.find(o=>o.id===id)||scene.userData.exploreSlots.find(o=>o.id===id)?.spot,
      look:(a,b,z)=>{targetX=a+Math.round((yaw-a)/(PI*2))*PI*2;targetY=b;targetZ=z;spin=0;clearHover();request()}
    });
    enabled=true;count();mount();
    const fetchModels=()=>import('./landscape-assets.js?v=light4');
    atlas.dataset.assets='loading';
    fetchModels().then(m=>m.installLandscapeAssets(scene,renderer,()=>{walk.ready();count();request()})).then(()=>{
      atlas.dataset.assets=scene.userData.exploreSlots.every(s=>s.spot.enabled)?'ready':'partial';
      walk.ready();request();
    }).catch(e=>{atlas.dataset.assets='error';console.warn('模型载入失败',e)});
  }catch(e){console.error('海岸场景初始化失败',e);return fallback()}
  new MutationObserver(mount).observe(document.body,{attributes:true,attributeFilter:['data-page']});
  for(const el of [$('#prep'),$('#progress')])new MutationObserver(()=>{
    if(host===el&&focusView.open&&el.dataset.phase!=='loading')immerse(false);
  }).observe(el,{attributes:true,attributeFilter:['data-phase']});
  new ResizeObserver(size).observe(canvas);
  const pause=new MutationObserver(()=>{
    obscured=!!document.querySelector('dialog[open]:not(#focus-view)');
    request();
  });
  for(const dialog of document.querySelectorAll('dialog:not(#focus-view)'))pause.observe(dialog,{attributes:true,attributeFilter:['open']});
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;request()}).observe(atlas);
  document.addEventListener('visibilitychange',()=>{stop();request()});
  reduced.addEventListener('change',request);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();fallback()});
  canvas.addEventListener('webglcontextrestored',()=>{enabled=true;lastPage='';mount()});
})();
