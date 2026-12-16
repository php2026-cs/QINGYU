(() => {
  const $=s=>document.querySelector(s);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const icon=name=>`<svg class="ico" aria-hidden="true"><use href="#${name}"/></svg>`;
  for(const [sel,name] of [['#tab-voice','mic'],['#tab-write','pen']]){
    $(sel).insertAdjacentHTML('afterbegin',icon(name));
  }
  $('.camera-placeholder span').innerHTML=icon('lens');
  for(const [i,box] of [...document.querySelectorAll('.info-symbol')].entries()){
    box.innerHTML=icon(['support-icon','lens','lock','pen','lens','lock','sun','support-icon'][i]);
  }
  // Give each postcard a little depth without displacing its controls.
  document.querySelectorAll('.flow-card,.interview-question,.progress-card,.interview-right,.care-card,.sample-card').forEach(card=>{
    card.addEventListener('pointermove',event=>{
      if(event.pointerType!=='mouse'||reduced.matches||event.buttons) return;
      const rect=card.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width-.5;
      const y=(event.clientY-rect.top)/rect.height-.5;
      card.style.setProperty('--pan',`${x*22}px`);
      card.style.setProperty('--rise',`${y*10}px`);
    },{passive:true});
    card.addEventListener('pointerleave',()=>{
      card.style.removeProperty('--pan');
      card.style.removeProperty('--rise');
    });
  });
  const hint=$('.capture-aside');
  hint.querySelector('h2').textContent='分享前的小提醒';
  hint.querySelector('p').textContent='回答会提交至服务器，请尽量避免写下或说出姓名、学号等个人信息。';
  const balloon=$('.sky-balloon');
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduced.matches||document.body.dataset.page==='home')return;
    balloon.style.translate=`${(e.clientX/innerWidth-.5)*24}px ${(e.clientY/innerHeight-.5)*14}px`;
  },{passive:true});
  const report=$('.result-heading');
  report.insertAdjacentHTML('afterend',`<nav class="report-tabs" aria-label="报告目录"><button data-jump=".sample-card">报告解读</button><button data-jump=".care-card">下一步行动</button><button data-jump=".attr-card">判断依据</button><button data-jump=".nearby-card">附近资源</button></nav>`);
  $('.report-tabs').addEventListener('click',event=>{
    const link=event.target.closest('[data-jump]');
    if(!link)return;
    const panel=$(link.dataset.jump);
    panel.tabIndex=-1;
    panel.focus({preventScroll:true});
    panel.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    if(!reduced.matches)panel.animate?.([{boxShadow:'0 0 0 4px #ffab56aa'},{boxShadow:'0 0 0 12px #ffab5600'}],{duration:1050});
  });
})();
