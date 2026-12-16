// The cover and the walk share a clock. The sky, fog and water use the same weights.
window.bayHours=function({scene,sun,light,fill,night,dusk,sky,refresh}){
 const T=window.THREE,keys=['day','dusk','night'],names=['白天','黄昏','夜晚'];
 const icons=[
 '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.6 1.6M17.4 17.4 19 19M5 19l1.6-1.6M17.4 6.6 19 5"/>',
 '<path d="M2 16h20M6 20h12M6 16a6 6 0 1 1 12 0M12 3v3M3.8 7.6 6 9.5M18 9.5l2.2-1.9M2 12h1M21 12h1"/>',
 '<path d="M20.8 14.4A9 9 0 0 1 9.6 3.2a9 9 0 1 0 11.2 11.2ZM17 3v6M14 6h6"/>'
 ];
 let setting=0,page='home',from=[0,0],target=[0,0],start=-1,dirty=true;
 try{setting=Math.max(0,keys.indexOf(localStorage.getItem('qingyu.bay.hour')))}catch{}
 const nav=document.createElement('div');nav.className='bay-hours';nav.role='group';nav.ariaLabel='切换海湾光照';
 nav.innerHTML=keys.map((k,i)=>`<button type="button" data-hour="${k}"><svg aria-hidden="true" viewBox="0 0 24 24">${icons[i]}</svg>${names[i]}</button>`).join('');
 document.querySelector('#atlas .observatory').append(nav);
 const presets=[
  [0xfffaf0,0xa9cced,0xfff0cd,0xc3e1e9,0xd3edff,1.63,2.78,.71,15,24,-8],
  [0xffd0bd,0xab83bd,0xff9b4a,0xf9a58b,0xffb19b,1.17,3.23,.61,10,10,-16],
  [0x9cbeff,0x8b79c3,0xb8d3ff,0x496498,0x8a99ef,.76,1.29,.43,-9,19,-12]
 ];
 const c=presets.map(p=>p.map((n,i)=>i<5?new T.Color(n):n));
 const accents=[];
 function lantern(x,y,z,color,distance,energy){
  const l=new T.PointLight(color,0,distance,2);l.position.set(x,y,z);scene.add(l);accents.push([l,energy])
 }
 lantern(-7.4,18,-35.4,0xffae68,11,22);
 lantern(-27.4,23,-41,0xffce7b,11,28);
 lantern(3.7,13,-22.9,0xffac64,11,43);
 lantern(10.94,4.45,7.42,0xffb25f,8,19);
 lantern(-3.9,6,22.5,0xffbf8a,15,54);
 const keyLight=new T.PointLight(0xff9958,0,7,2);
 keyLight.position.set(0,3.5,-3);scene.add(keyLight);
 function apply(d,n){
  const a=Math.max(0,1-d-n),value=i=>a*c[0][i]+d*c[1][i]+n*c[2][i];
  function tint(out,i){out.setRGB(...['r','g','b'].map(k=>a*c[0][i][k]+d*c[1][i][k]+n*c[2][i][k]))}
  dusk.value=d;night.value=n;
  tint(light.color,0);tint(light.groundColor,1);tint(sun.color,2);tint(scene.fog.color,3);tint(fill.color,4);
  light.intensity=value(5);sun.intensity=value(6);fill.intensity=value(7);
  sun.position.set(value(8),value(9),value(10));keyLight.intensity=1.5*d+4.1*n;
  for(const [l,power] of accents)l.intensity=power*(n+.32*d);
  scene.fog.density=.0081+.0016*d+.003*n;
 }
 function select(snap){
  const i=page==='progress'?2:setting;
  nav.dataset.phase=keys[i];
  [...nav.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
  from=[dusk.value,night.value];target=[+(i===1),+(i===2)];
  if(snap||matchMedia('(prefers-reduced-motion: reduce)').matches){apply(...target);start=-1;sun.shadow.needsUpdate=true}
  else start=performance.now();
  dirty=true;refresh()
 }
 nav.addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn)return;
  setting=keys.indexOf(btn.dataset.hour);
  try{localStorage.setItem('qingyu.bay.hour',keys[setting])}catch{}
  select(false)
 });
 return {page(p){page=p;select(true)},tick(camera){
  keyLight.position.z=camera.position.z-1.85;
  if(start<0){if(dirty){dirty=false;scene.userData.tide.invalidate()}return false}
  const f=Math.min(1,(performance.now()-start)/950),u=f*f*(3-2*f);
  apply(from[0]+(target[0]-from[0])*u,from[1]+(target[1]-from[1])*u);
  if(f===1){sun.shadow.needsUpdate=true;start=-1;scene.userData.tide.invalidate()}
  return true
 }}
}
