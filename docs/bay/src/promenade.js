// The track follows the centreline of the existing 18 m pier.
window.pierWalk=function({atlas,canvas,focusView,request,reset,look,place,origin,reduced,scene}){
 const walk=document.createElement('div');
 walk.className='promenade';
 walk.innerHTML=`<div class="scenic" role="group" aria-label="观景方向">
 <button data-place="water" aria-pressed="true">海湾</button><button data-place="carousel">旋转木马</button><button data-place="ferris-wheel">摩天轮</button><button data-place="windmill">风车</button><button data-place="garden">天空岛</button>
 </div><div class="pace" role="group" aria-label="沿栈桥移动"><button data-step="-1" aria-label="沿栈桥后退"><svg viewBox="0 0 24 24"><path d="m5 9 7 7 7-7"/></svg><span>后退</span></button>
 <button data-reset title="回到栈桥起点" aria-label="回到栈桥起点"><output>0.0 m</output><i></i></button>
 <button data-step="1" aria-label="沿栈桥前进"><span>前进</span><svg viewBox="0 0 24 24"><path d="m5 15 7-7 7 7"/></svg></button></div>`;
 atlas.querySelector('.observatory').append(walk);
 canvas.setAttribute('aria-label','海湾栈桥，拖动环视，沉浸模式用 W 和 S 或上下键前后移动，滚轮缩放，按 0 回到起点');
 const held=new Map(),out=walk.querySelector('output'),dest=[...walk.querySelectorAll('[data-place]')];
 let distance=0,velocity=0,watch=null,goal=0;
 function select(id){for(const b of dest)b.setAttribute('aria-pressed',String(b.dataset.place===id))}
 function cancel(){watch=null;select('')}
 function stop(){held.clear();velocity=0;goal=distance;walk.querySelectorAll('.pressed').forEach(e=>e.classList.remove('pressed'))}
 function home(){
  stop();goal=distance=0;origin.set(0,2.71,0);watch=null;show();select('water')
 }
 function show(){
  out.value=distance.toFixed(1)+' m';walk.style.setProperty('--at',((distance+2.25)/16.9*100)+'%');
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
 function push(key,v){
  if(!held.has(key)){goal=distance+v*.48;held.set(key,v)}
  request()
 }
 for(const b of walk.querySelectorAll('[data-step]')){
  const v=Number(b.dataset.step);
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('pressed');push('p'+e.pointerId,v)};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{held.delete('p'+e.pointerId);b.classList.remove('pressed')};
  b.onclick=e=>{if(!e.detail){goal=distance+v*.85;request()}}
 }
 const move={KeyW:1,KeyS:-1,ArrowUp:1,ArrowDown:-1};
 window.addEventListener('keydown',e=>{
  if(!focusView.open||e.metaKey||e.ctrlKey||e.altKey)return;
  const v=move[e.code];if(!v)return;
  e.preventDefault();e.stopPropagation();push(e.code,v)
 },true);
 window.addEventListener('keyup',e=>held.delete(e.code));
 window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
 function step(dt){
  if(!focusView.open)return false;
  let v=0;held.forEach(m=>v+=m);
  if(v)goal=distance+Math.sign(v)*.48;
  goal=Math.min(14.65,Math.max(-2.25,goal));
  const next=v?Math.sign(v)*2.45:Math.min(2.45,Math.max(-2.45,(goal-distance)*9));
  velocity+=(next-velocity)*(1-Math.exp(-dt*14));
  let drift=velocity*dt;
  if(!v&&Math.abs(drift)>Math.abs(goal-distance))drift=goal-distance;
  distance=Math.max(-2.25,Math.min(14.65,distance+drift));
  if(Math.abs(goal-distance)<.001&&!v){velocity=0;distance=goal}
  const bob=reduced.matches?0:Math.min(Math.abs(velocity)*.4,1);
  origin.set(.018*bob*Math.sin(distance*4.1),2.71+.021*bob*Math.sin(distance*8.2),-distance);
  show();
  if(watch&&Math.abs(velocity)>.001)target();
  return Math.abs(velocity)>.001||Math.abs(goal-distance)>.001;
 }
 function ready(){
  for(const b of dest){
   const id=b.dataset.place;if(id==='water'||id==='garden')continue;
   const s=place(id);b.disabled=!s?.enabled;
   b.title=b.disabled?'模型加载中':'转向'+s.label
  }
 }
 ready();home();return {step,home,cancel,stop,ready}
}
