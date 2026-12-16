const canvas=document.querySelector('#world'),ctx=canvas.getContext('2d'),$=s=>document.querySelector(s);
let room=0n, w=0,h=0,px=0,py=0,transition=1;
const themes=[['月光图书馆','#142746','#86b5e5','#f7d7a4'],['水母温室','#143c45','#71d9c7','#f6c6dd'],['星鲸观测台','#252044','#b5a5ed','#ffe1a1'],['云朵茶室','#49334b','#e5b4c9','#f9dfb2'],['海底邮局','#18344c','#83c5dc','#f3b6a0'],['梦境画廊','#35334d','#c3b5f4','#f9c9ac']];
const audio=new Audio('../../bay/public/tide.wav');audio.loop=true;audio.volume=.28;
function seed(n){let x=Number(BigInt.asUintN(32,n^ (n>>32n)))>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
let stars=[],objects=[],theme;
function load(){const r=seed(room+913n);theme=themes[Math.floor(r()*themes.length)];stars=Array.from({length:85},()=>[r(),r(),r()*2+.4,r()*6]);objects=Array.from({length:9},()=>[r(),r(),r(),r()]);$('#caption').textContent='第 '+room.toString()+' 间 · '+theme[0];$('#prev').disabled=room===0n;try{$('#note').value=localStorage.getItem('whale-dream:'+room)||''}catch{}transition=0}
function go(n){room=n<0n?0n:n;load()}
function resize(){const d=Math.min(devicePixelRatio,2);w=innerWidth;h=innerHeight;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)}
addEventListener('resize',resize);resize();load();
function ellipse(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function line(x,y,a,b,c,width=1){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()}
function arch(x,y,ww,hh,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x-ww/2,y);ctx.lineTo(x-ww/2,y-hh+ww/2);ctx.arc(x,y-hh+ww/2,ww/2,Math.PI,0);ctx.lineTo(x+ww/2,y);ctx.closePath();ctx.fill()}
function draw(ms){const t=ms/1000;transition=Math.min(1,transition+.025);const [name,bg,accent,gold]=theme;const cx=w/2+px*14,cy=h*.49+py*8,s=Math.min(w,h);const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,bg);g.addColorStop(1,'#10192c');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
for(const [x,y,r,p] of stars){ctx.globalAlpha=.35+.35*Math.sin(t*.7+p);ellipse(x*w,y*h*.64,r,r,gold)}ctx.globalAlpha=1;
const floor=h*.79;ctx.fillStyle='#c7a995';ctx.beginPath();ctx.moveTo(cx-s*.37,cy+s*.19);ctx.lineTo(cx+s*.37,cy+s*.19);ctx.lineTo(w,floor);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.lineTo(0,floor);ctx.closePath();ctx.fill();
for(let i=-8;i<=8;i++)line(cx+i*s*.045,cy+s*.19,cx+i*s*.21,h,'#8d7d8055');for(let i=1;i<7;i++){const y=cy+s*.19+(h-cy-s*.19)*(i/6)**2;line(0,y,w,y,'#8d7d8055')}
const dw=s*.25,dh=s*.44,dy=cy+s*.19;arch(cx,dy,dw+18,dh+12,gold);arch(cx,dy,dw,dh,bg);ctx.save();ctx.beginPath();ctx.rect(cx-dw/2,dy-dh,dw,dh);ctx.clip();for(const [x,y,r,p] of stars)ellipse(cx-dw/2+x*dw,dy-dh+y*dh,r,r,accent);ctx.restore();ellipse(cx,dy-dh*.52,dw*.23,dw*.23,accent);ellipse(cx+dw*.08,dy-dh*.57,dw*.21,dw*.21,bg);ctx.fillStyle=gold;ctx.textAlign='center';ctx.font='13px system-ui';ctx.fillText('下一扇门',cx,dy+24);
for(let side of [-1,1]){const x=cx+side*s*.39;arch(x,cy+s*.08,s*.18,s*.34,'#ffffff22');arch(x,cy+s*.08,s*.16,s*.32,bg);ellipse(x,cy-s*.07,s*.045,s*.045,gold);for(let j=0;j<4;j++)line(x-s*.07,cy+j*s*.035,x+s*.07,cy+j*s*.035,accent,2)}
for(let i=0;i<objects.length;i++){const [a,b,c,d]=objects[i],x=cx+(i%2?1:-1)*s*(.25+a*.23),y=cy+s*(.19+b*.22),r=s*(.012+c*.025);ellipse(x,y+12,r*1.4,r*.35,'#423d4c55');ellipse(x,y+Math.sin(t+d*6)*3,r,r*.85,i%2?accent:gold)}
// floating whale-shaped lantern
const bx=cx+s*.29,by=cy-s*.25+Math.sin(t*.8)*8;ellipse(bx,by,s*.068,s*.036,accent);ellipse(bx-s*.065,by-s*.018,s*.025,s*.012,accent);ellipse(bx-s*.065,by+s*.012,s*.025,s*.012,accent);ellipse(bx+s*.035,by-s*.005,2.5,2.5,bg);line(bx,by-s*.035,bx,by-s*.075,gold,2);
if(transition<1){ctx.fillStyle='rgba(16,25,44,'+(1-transition)+')';ctx.fillRect(0,0,w,h)}requestAnimationFrame(draw)}
requestAnimationFrame(draw);canvas.addEventListener('pointermove',e=>{px=e.clientX/w-.5;py=e.clientY/h-.5});canvas.addEventListener('click',e=>{if(Math.abs(e.clientX-w/2)<Math.min(w,h)*.16&&e.clientY>h*.2&&e.clientY<h*.75)go(room+1n)});
$('#next').onclick=()=>go(room+1n);$('#prev').onclick=()=>go(room-1n);$('#home').onclick=()=>go(0n);$('#write').onclick=()=>$('#journal').hidden=false;$('#close').onclick=()=>$('#journal').hidden=true;$('#save').onclick=()=>{try{localStorage.setItem('whale-dream:'+room,$('#note').value);$('#status').textContent='星光已收藏在这间小屋。'}catch{$('#status').textContent='浏览器存储不可用。'}};$('#music').onclick=async()=>{if(audio.paused){try{await audio.play();$('#music').textContent='♪ 暂停'}catch{$('#status').textContent='音乐暂时无法播放。'}}else{audio.pause();$('#music').textContent='♪ 音乐'}};addEventListener('keydown',e=>{if(e.target.matches('textarea'))return;if(e.key==='ArrowRight')go(room+1n);if(e.key==='ArrowLeft')go(room-1n)});
