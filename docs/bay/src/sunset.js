(() => {
  const hero = document.querySelector('.hero');
  const coast = hero.querySelector('.coast');
  const cat = hero.querySelector('.cat');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const random = (lo, hi) => lo + Math.random() * (hi - lo);
  const petals = coast.querySelector('.petals');
  const tide = coast.querySelector('.tide');
  const shower = coast.querySelector('.sunshower');
  const lights = document.querySelector('.fireflies');
  for (let i=0;i<26;i++) {
    const light = document.createElement('i');
    const x = i<18 ? random(2,98) : i%2 ? random(1,7) : random(93,99);
    light.style.cssText = `left:${x}%;top:${i<18 ? random(23,47) : random(46,92)}%;animation-delay:-${random(0,6)}s;animation-duration:${random(3.5,7)}s`;
    lights.append(light);
  }
  for (let i=0;i<44;i++) {
    const drop = document.createElement('i');
    drop.style.cssText = `left:${random(49,110)}%;animation-delay:-${random(0,2)}s;animation-duration:${random(.9,1.8)}s`;
    shower.append(drop);
  }
  for (let i=0;i<12;i++) {
    const leaf = document.createElement('i');
    leaf.style.cssText = `left:${random(51,113)}%;--d:${random(6,12)}px;--t:${random(8,17)}s;animation-delay:-${random(1,14)}s`;
    petals.append(leaf);
  }
  for (let i=0;i<42;i++) {
    const foam = document.createElement('i');
    const line = i < 23;
    foam.style.cssText = `left:${line ? random(56,64) : random(44,82)}%;top:${random(59,99)}%;width:${random(1.6,5)}%;height:${random(1,3)}px;animation-duration:${random(2,5)}s;animation-delay:-${random(0,4)}s`;
    tide.append(foam);
  }

  // Native dialogs are in the browser's top layer. Keep effects in the same
  // viewport as the pointer without changing any panel's scrollable area.
  function effectsLayer() {
    const host = document.querySelector('dialog[open]') || document.body;
    let layer = host.querySelector(':scope > .sun-dust');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'sun-dust';
      layer.setAttribute('aria-hidden','true');
      host.append(layer);
    }
    return layer;
  }
  function particle(type, x, y, frames, duration, tint, delay=0) {
    if (motion.matches || !Element.prototype.animate) return;
    const item = document.createElement('span');
    item.className = `fx ${type}`;
    if (type === 'heart') {
      item.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 22C-9 8 7-3 12 6C18-3 33 8 12 22Z"/></svg>';
    }
    item.style.left = x + 'px';
    item.style.top = y + 'px';
    if (tint) item.style.setProperty('--tint',tint);
    effectsLayer().append(item);
    const animation = item.animate(frames,{duration,delay,fill:'both',easing:'ease-out'});
    animation.oncancel = animation.onfinish = () => item.remove();
  }
  function burst(x,y,amount=8,shade='#f5782c',size=1) {
    for (let i=0;i<amount;i++) {
      const a = 2*Math.PI*i/amount+random(-.22,.22);
      const r = random(33,65)*size;
      const move = `translate(${Math.cos(a)*r}px,${Math.sin(a)*r}px)`;
      particle(i%2 ? 'dot':'star',x,y,[
        {opacity:0,transform:'scale(.35)'},
        {opacity:1,offset:.24},
        {opacity:0,transform:`${move} rotate(85deg) scale(.68)`},
      ],random(440,770),[shade,'#fff6ce','#fca539'][i%3]);
    }
  }
  function wave(x,y,large=false) {
    for (let i=0;i<(large ? 3 : 1);i++) {
      particle('wave',x,y,[
        {opacity:1,transform:'scale(.15)'},
        {opacity:.94,offset:.28},
        {opacity:0,transform:`scale(${large ? 2.3 : 1.2})`},
      ],large ? 1250 : 850,null,i*165);
    }
  }
  function trail(x,y,shade) {
    particle('star',x,y,[
      {opacity:1,transform:'scale(.36)'},
      {opacity:1,transform:'translateY(-8px) rotate(32deg) scale(.98)',offset:.29},
      {opacity:0,transform:`translate(${random(-21,21)}px,-32px) rotate(78deg) scale(.07)`},
    ],690,shade);
  }
  let lastMove = -100, lastWave = -120;
  function landscape(e,click) {
    if (motion.matches || e.target.closest('button, a')) return;
    const x=e.clientX, y=e.clientY;
    const bounds=coast.getBoundingClientRect();
    const u=(x-bounds.left)/bounds.width, v=(y-bounds.top)/bounds.height;
    const water = u>.41 && v>.585 && u<.88 && (u<.65 || v>.76) && (u<.74 || v<.89);
    if (click) {
      if (water) wave(x,y,true);
      burst(x,y,water?12:9,water?'#fff9bf':'#f5a034',1.45);
      return;
    }
    hero.style.setProperty('--drift',`${(u-.7)*48}px`);
    hero.style.setProperty('--lift',`${(v-.5)*17}px`);
    if (water && e.timeStamp-lastWave>115) {
      wave(x,y);
      lastWave=e.timeStamp;
    } else if (!water) trail(x,y,u>.5 ? '#fff9cd':'#f7b15c');
  }
  // One halo follows the pointer on every route, including dynamically
  // generated questions, calendar days and report sections.
  const halo = document.createElement('i');
  halo.className = 'sun-cursor';
  const editing = 'textarea, [contenteditable=true], input:not([type=radio],[type=checkbox]), video, audio';
  let lastX, lastY, fade;
  function rest() {
    clearTimeout(fade);
    halo.classList.remove('lit');
    lastX = lastY = undefined;
  }
  document.addEventListener('pointermove', e=>{
    if (motion.matches || e.pointerType!=='mouse' || e.buttons) return;
    if (e.target.closest(editing)) { rest(); return; }
    const layer = effectsLayer();
    if (halo.parentNode !== layer) layer.append(halo);
    const x=e.clientX, y=e.clientY;
    halo.style.transform=`translate3d(${x}px,${y}px,0)`;
    halo.classList.add('lit');
    clearTimeout(fade);
    fade=setTimeout(rest,540);
    if (e.timeStamp-lastMove<42 || (lastX!==undefined && Math.hypot(x-lastX,y-lastY)<9)) return;
    lastMove=e.timeStamp;
    lastX=x; lastY=y;
    if (hero.closest('[data-world=bay]') && hero.contains(e.target) && !e.target.closest('button,a')) {
      landscape(e,false);
      return;
    }
    trail(x+random(-5,5),y+5,random(0,1)>.5?'#ffb02f':'#fb8744');
    particle('dot',x,y,[
      {opacity:.95,transform:'scale(.84)'},
      {opacity:0,transform:`translate(${random(-13,13)}px,18px) scale(.1)`},
    ],490,'#ffac43');
  },{passive:true,capture:true});
  document.addEventListener('pointerleave',rest);
  document.addEventListener('pointerdown',rest,true);
  document.addEventListener('scroll',rest,true);
  window.addEventListener('blur',rest);
  motion.addEventListener('change',()=>{
    rest();
    document.querySelectorAll('.sun-dust').forEach(layer=>layer.remove());
  });
  hero.addEventListener('pointerleave',()=>{
    hero.style.removeProperty('--drift');
    hero.style.removeProperty('--lift');
  });
  let catTimer;
  cat.addEventListener('click',()=>{
    clearTimeout(catTimer);
    cat.classList.add('happy');
    catTimer=setTimeout(()=>cat.classList.remove('happy'),1700);
    const box=cat.getBoundingClientRect();
    for (let i=0;i<4;i++) {
      particle('heart',box.left+box.width*.5,box.top+4,[
        {opacity:0,transform:'scale(.3)'},
        {opacity:1,offset:.24},
        {opacity:0,transform:`translate(${(i-1.5)*26}px,${random(-104,-66)}px) rotate(${random(-18,18)}deg) scale(1.2)`},
      ],1120,null,i*125);
    }
  });
  for (const card of document.querySelectorAll('.experience')) {
    card.addEventListener('pointermove', e=>{
      if (motion.matches || e.pointerType!=='mouse') return;
      const box=card.getBoundingClientRect();
      const x=(e.clientX-box.left)/box.width, y=(e.clientY-box.top)/box.height;
      const props={mx:x*100+'%',my:y*100+'%',rx:(.5-y)*9+'deg',ry:(x-.5)*9+'deg',ix:(x-.5)*16+'px',iy:(y-.5)*12+'px'};
      for (const [key,value] of Object.entries(props)) card.style.setProperty('--'+key,value);
    });
    card.addEventListener('pointerleave',()=> {
      for (const key of ['rx','ry','ix','iy','mx','my']) card.style.removeProperty('--'+key);
    });
  }
  for (const mood of document.querySelectorAll('.mood')) {
    mood.addEventListener('pointerenter', e=>{
      if (motion.matches || e.pointerType!=='mouse') return;
      const box=mood.querySelector('img').getBoundingClientRect();
      const x=box.left+box.width/2, y=box.top+box.height/2;
      const shade=getComputedStyle(mood).getPropertyValue('--hue');
      if (mood.matches(':nth-child(4),:nth-child(5)')) {
        for (let i=0;i<5;i++) particle('rain',x+random(-19,22),y+8,[
          {transform:'rotate(24deg) scale(.6)',opacity:.9},
          {transform:'translate(-17px,37px) rotate(24deg)',opacity:0}
        ],530,null,i*65);
      } else {
        burst(x,y,9,shade,1.15);
      }
    });
  }
  document.addEventListener('click',e=>{
    if (motion.matches || e.target.closest(editing+', :disabled, .cat')) return;
    const target=e.target.closest('button,a,label');
    if (!target && !e.detail) return;
    if (!target && hero.closest('[data-world=bay]') && hero.contains(e.target)) return landscape(e,true);
    // A label sends a second click to its input. Only draw the original one.
    if (e.target.matches('input') && !e.detail) return;
    if (!e.detail && !target.getClientRects().length) return;
    if (!target && !window.getSelection()?.isCollapsed) return;
    const box=!e.detail && target.getBoundingClientRect();
    const x=e.detail ? e.clientX : box.left+box.width/2;
    const y=e.detail ? e.clientY : box.top+box.height/2;
    particle('flash',x,y,[{opacity:.9,transform:'scale(.18)'},{opacity:0,transform:'scale(1.3)'}],380);
    if (target?.matches('.beacon,.mood,.experience,.bubble,.primary-btn')) burst(x,y,10);
    else burst(x,y,7,'#f98b3a',.86);
  },true);
  // A click opens the editor immediately. Repeat the small flourish on the selected icon there.
  document.getElementById('weather').addEventListener('click',()=>{
    requestAnimationFrame(()=>{
      const active=document.querySelector('#entry[open] .mood[aria-pressed=true]');
      if (!active || motion.matches) return;
      const box=active.getBoundingClientRect();
      burst(box.left+box.width/2,box.top+box.height*.35,11,'#f97930',1.32);
    });
  });
})();
