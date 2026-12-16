// Hand-drawn rounded lettering. Each glyph has its own moving ink clipped
// by the actual strokes; no dependency on locally installed Chinese fonts.
(() => {
  const heading=document.getElementById('hero-title');
  if(!heading||!window.Path2D)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const {PI,sin,cos,min,max}=Math;
  const design=[
    // character, position, tilt, ink width, path, palette
    ['今',11,13,-5,13,'M9 42Q30 34 49 9Q65 26 91 37M44 38L55 45M23 60Q55 57 78 59Q69 77 51 91',['#fa8a35','#ca3d27','#ffd157']],
    ['天',116,11,3,13,'M22 18Q50 16 79 15M10 46Q50 42 91 43M51 18C52 59 44 79 13 90M51 47Q64 79 88 88',['#ffbd2f','#e55b16','#ffef79']],
    ['，',218,12,8,12.5,'M16 71Q18 84 7 92',['#fc9046','#dc5233','#ffe990']],
    ['心',242,6,-6,14,'M14 47Q14 61 7 72M32 36Q27 80 46 84Q70 91 73 70M48 13Q56 19 63 30M80 39Q89 46 93 58',['#ff846b','#d83451','#ffca73']],
    ['情',349,13,4,9.3,'M9 32L6 48M21 10Q19 50 21 91M31 28L35 38M43 17Q67 15 85 15M46 30L83 29M39 44L92 43M64 7L65 42M46 91L46 57Q63 55 84 56L85 91L75 91M48 68L83 67M48 79L82 78',['#ff9761','#c64044','#ffcf81']],
    ['怎',46,128,-4,9.8,'M33 8Q27 22 13 31M27 18Q58 16 86 15M42 20L42 54M45 32L77 31M46 46L81 45M15 66Q14 76 9 82M31 64Q29 88 42 90Q70 94 72 80M49 61L58 70M79 61Q88 68 92 77',['#39bec3','#14658a','#a7f6d5']],
    ['么',148,127,4,13,'M53 10Q38 32 19 42M73 33Q51 64 16 84Q49 86 83 77M68 59Q81 69 91 88',['#67c782','#15776d','#f2e973']],
    ['样',249,126,-3,10.4,'M8 32L39 30M25 10Q27 64 24 91M22 38Q17 54 6 65M27 42L39 53M52 11L58 20M81 8L75 20M47 29L89 28M49 46L87 45M43 64Q68 62 94 62M68 30L68 93',['#ffbd38','#da511f','#ffe67e']],
    ['？',359,126,8,15.4,'M18 29C22 3 81 4 77 32C74 51 48 45 47 64M46 87L46 88',['#f77a83','#a74062','#ffc988']]
  ];
  const surface=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
  const panel=surface(1392,738),ctx=panel.getContext('2d');
  const ink=surface(336,336),p=ink.getContext('2d');
  if(!ctx||!p)return;
  panel.ariaHidden='true';
  panel.textContent=heading.textContent;
  heading.ariaLabel=panel.textContent;
  heading.replaceChildren(panel);
  const glyphs=design.map(([char,x,y,deg,width,path,colors],i)=>{
    const shape=new Path2D(path);
    const mask=surface(336,336),outline=surface(336,336);
    for(const canvas of [mask,outline]){
      const b=canvas.getContext('2d');
      b.scale(3,3);b.translate(6,6);
      b.lineCap='round';b.lineJoin='round';
      if(canvas===outline){
        b.translate(0,2.1);b.strokeStyle='#a45135';b.lineWidth=width+6.6;b.stroke(shape);
        b.translate(0,-2.1);b.strokeStyle='#fff9da';b.lineWidth=width+6.7;b.stroke(shape);
        b.strokeStyle=colors[1];b.lineWidth=width+.94;b.stroke(shape);
      }else{
        b.lineWidth=width;b.stroke(shape);
      }
    }
    const gradient=p.createLinearGradient(0,0,14,100);
    gradient.addColorStop(0,colors[0]);gradient.addColorStop(1,colors[1]);
    return {char,x,y,deg,width,mask,outline,shape,colors,gradient,boost:0,phase:i*1.76};
  });
  const dot=(x,y,r,c)=>{
    p.fillStyle=c;p.beginPath();p.arc(x,y,r,0,PI*2);p.fill();
  };
  function fill(g,i,t){
    p.setTransform(3,0,0,3,18,18);
    p.globalCompositeOperation='source-over';p.globalAlpha=1;
    p.fillStyle=g.gradient;p.fillRect(-6,-6,112,112);
    p.lineCap='round';p.lineJoin='round';
    const a=g.phase;
    // Ribbons of ink run through every stroke, including the small crossbars.
    for(let j=-1;j<11;j++){
      p.beginPath();
      for(let x=-8;x<=110;x+=3){
        const y=j*12+sin(x*.116+a+j*.3)*3.54+3*cos(x*.061-a)-x*.066;
        p.lineTo(x,y);
      }
      p.globalAlpha=.6;p.strokeStyle=g.colors[2];p.lineWidth=j%2?1.27:2.86;p.stroke();
    }
    p.globalAlpha=.9;
    for(let j=0;j<20;j++){
      const x=((j%4)*27+a*8.15+8*sin(j*4))%113-5;
      const y=(Math.floor(j/4)*24+j*7.7+6*sin(a+j*.39))%106;
      const k=(i+j)%3;
      if(k===0){
        for(let l=0;l<5;l++){
          const b=l*2*PI/5+a*.57;
          dot(x+cos(b)*2.34,y+sin(b)*2.34,1.695,'#fffbd7');
        }
        dot(x,y,1.41,'#ffc347');
      }else if(k===1){
        const r=2.93+sin(t*2.83+j);
        p.beginPath();p.moveTo(x,y-r*1.42);p.quadraticCurveTo(x,y,x+r,y);
        p.quadraticCurveTo(x,y,x,y+r*1.42);p.quadraticCurveTo(x,y,x-r,y);
        p.quadraticCurveTo(x,y,x,y-r*1.42);p.fillStyle='#fffad4';p.fill();
      }else{
        dot(x,y,1.45,g.colors[2]);dot(x+3,y+3,.88,'#fffacf');
      }
    }
    p.globalAlpha=.52;p.strokeStyle='#fff3c2';p.lineWidth=1.061;p.setLineDash([6,19,1,6]);p.lineDashOffset=-a*9;
    p.stroke(g.shape);p.setLineDash([]);
    p.globalAlpha=1;p.globalCompositeOperation='destination-in';
    p.drawImage(g.mask,-6,-6,112,112);
  }
  let time=0,last=0,visible=false,raf=0;
  function paint(now){
    raf=0;
    if(!visible||document.hidden)return;
    if(!reduce.matches)raf=requestAnimationFrame(paint);
    if(now-last<33&&!reduce.matches)return;
    const dt=reduce.matches?0:min(.075,(now-last)/1000);
    time+=dt;last=now;
    ctx.setTransform(3,0,0,3,0,0);ctx.clearRect(0,0,464,246);
    glyphs.forEach((g,i)=>{
      g.boost=max(0,g.boost-dt*.72);
      g.phase+=dt*(1.17+2.69*g.boost);
      fill(g,i,time);
      const step=reduce.matches?1:min(1,max(0,(time-.06*i)*2.52));
      const intro=1-(1-step)**3;
      const lift=reduce.matches?0:sin(time*1.603+i*1.33)*1.8-6*g.boost;
      ctx.save();ctx.translate(g.x+50,g.y+50+lift+12*(1-intro));
      ctx.rotate((g.deg+g.boost*4)*PI/180);
      ctx.globalAlpha=.4+intro*.6;
      const scale=.86+.14*intro+.047*g.boost;
      ctx.scale(scale,scale);
      ctx.drawImage(g.outline,-56,-56,112,112);
      ctx.drawImage(ink,-56,-56,112,112);
      ctx.restore();
    });
  }
  document.querySelector('.hero').addEventListener('pointermove',e=>{
    if(e.buttons||reduce.matches)return;
    const r=panel.getBoundingClientRect();
    const x=(e.clientX-r.left)*464/r.width,y=(e.clientY-r.top)*246/r.height;
    for(const g of glyphs)if(x>g.x&&x<g.x+96&&y>g.y&&y<g.y+100)g.boost=1;
  },{passive:true});
  const refresh=()=>{
    cancelAnimationFrame(raf);raf=0;
    if(visible&&!document.hidden&&!document.body.classList.contains('exploring'))raf=requestAnimationFrame(paint);
  };
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(heading);
  new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class']});
  reduce.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
})();
