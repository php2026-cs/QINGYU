// The track follows the centreline of the existing 18 m pier.
window.pierWalk=function({atlas,canvas,focusView,request,reset,look,place,origin,reduced,scene,heading}){
 const walk=document.createElement('div');
 walk.className='promenade';
 walk.innerHTML=`<div class="scenic" role="group" aria-label="观景方向">
 <button data-place="water" aria-pressed="true">海湾</button><button data-place="carousel">旋转木马</button><button data-place="ferris-wheel">摩天轮</button><button data-place="windmill">风车</button><button data-place="garden">天空岛</button>
 </div><div class="pace" role="group" aria-label="自由移动"><button data-step="-1" aria-label="沿栈桥后退"><svg viewBox="0 0 24 24"><path d="m5 9 7 7 7-7"/></svg><span>后退</span></button>
 <button data-reset title="回到栈桥起点" aria-label="回到栈桥起点"><output>0.0 m</output><i></i></button>
 <button data-step="1" aria-label="沿栈桥前进"><span>前进</span><svg viewBox="0 0 24 24"><path d="m5 15 7-7 7 7"/></svg></button></div>`;
 const pace=walk.querySelector('.pace');for(const [axis,label] of [['left','左移'],['right','右移'],['up','升高'],['down','降低']]){const b=document.createElement('button');b.dataset.axis=axis;b.textContent=label;b.style.cssText='min-width:40px;pointer-events:auto';pace.append(b)}pace.style.flexWrap='wrap';atlas.querySelector('.observatory').append(walk);
 canvas.setAttribute('aria-label','自由漫游：WASD 或方向键移动，Q/E 升降，拖动环视，0 回到起点');
 const held=new Map(),out=walk.querySelector('output'),dest=[...walk.querySelectorAll('[data-place]')];
 let distance=0,velocity=0,watch=null,goal=0;const vel=new THREE.Vector3();
 function select(id){for(const b of dest)b.setAttribute('aria-pressed',String(b.dataset.place===id))}
 function cancel(){watch=null;select('')}
 function stop(){held.clear();vel.set(0,0,0);velocity=0;goal=distance;walk.querySelectorAll('.pressed').forEach(e=>e.classList.remove('pressed'))}
 function home(){
  stop();goal=distance=0;origin.set(0,2.71,0);watch=null;show();select('water')
 }
 function show(){
  out.value=Math.hypot(origin.x,origin.z).toFixed(1)+' m';walk.style.setProperty('--at',((distance+2.25)/16.9*100)+'%');
 }
 function target(){
  if(!watch)return;
  const s=place(watch);if(!s)return;
  const {x,y,z}=s.o.getWorldPosition(new THREE.Vector3()).sub(origin);
  const zoom=watch==='garden'?Math.min(2.5,Math.hypot(x,z)*.082):watch==='ferris-wheel'?1.21:1.35;
  look(Math.atan2(-x,-z),Math.atan2(y,Math.hypot(x,z)),zoom);
 }
 for(const b of dest)b.onclick=()=>{
  watch=b.dataset.place;select(watch);
  if(watch==='water'){watch=null;look(0,innerHeight>innerWidth?.13:.034,1)}else target();
  request();canvas.focus({preventScroll:true});
 };
 walk.querySelector('[data-reset]').onclick=()=>{reset(true);canvas.focus({preventScroll:true})};
 function push(key,v){held.set(key,v);cancel();request()}
 const axes={left:[-1,0,0],right:[1,0,0],up:[0,1,0],down:[0,-1,0]};
 for(const b of walk.querySelectorAll('[data-step],[data-axis]')){
 const v=b.dataset.axis?axes[b.dataset.axis]:[0,0,Number(b.dataset.step)];
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('pressed');push('p'+e.pointerId,v)};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{held.delete('p'+e.pointerId);b.classList.remove('pressed')};
 }
 const move={KeyW:[0,0,1],KeyS:[0,0,-1],KeyA:axes.left,KeyD:axes.right,KeyE:axes.up,KeyQ:axes.down,ArrowUp:[0,0,1],ArrowDown:[0,0,-1],ArrowLeft:axes.left,ArrowRight:axes.right};
 window.addEventListener('keydown',e=>{if(!focusView.open||e.metaKey||e.ctrlKey||e.altKey||!move[e.code])return;e.preventDefault();e.stopPropagation();push(e.code,move[e.code])},true);
 window.addEventListener('keyup',e=>held.delete(e.code));
 window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
 function step(dt){if(!focusView.open)return false;const input=new THREE.Vector3();held.forEach(v=>input.add(new THREE.Vector3(...v)));if(input.lengthSq()>1)input.normalize();const y=heading(),speed=3.8;const desired=new THREE.Vector3(input.x*Math.cos(y)-input.z*Math.sin(y),input.y,input.x*-Math.sin(y)-input.z*Math.cos(y)).multiplyScalar(speed);vel.lerp(desired,1-Math.exp(-dt*12));origin.addScaledVector(vel,dt);origin.y=Math.max(.35,origin.y);distance=Math.hypot(origin.x,origin.z);show();return vel.lengthSq()>.00001||held.size>0}
 function ready(){
  for(const b of dest){
   const id=b.dataset.place;if(id==='water'||id==='garden')continue;
   const s=place(id);b.disabled=!s?.enabled;
   b.title=b.disabled?'模型加载中':'转向'+s.label
  }
 }
 ready();home();return {step,home,cancel,stop,ready}
}
