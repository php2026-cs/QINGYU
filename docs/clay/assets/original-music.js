// Ten original procedural chamber/ambient compositions. No external samples.
const P=(name,bpm,chords,melody,lead)=>({name,bpm,chords,melody,lead});
export const pieces=[
P("月光来信",68,[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,62]],[76,null,74,72,69,null,72,76,77,null,76,72,74,null,71,67],"piano"),
P("云间小径",84,[[50,57,62,65],[46,53,58,62],[48,55,60,64],[45,52,57,64]],[74,77,81,null,77,74,72,null,76,79,84,null,81,76,69,null],"flute"),
P("鲸落星海",56,[[45,52,57,60],[41,48,53,60],[48,55,60,64],[43,50,55,62]],[69,null,null,72,76,null,74,null,72,null,67,69,71,null,null,67],"cello"),
P("陶土与晨光",92,[[48,55,60,64],[53,60,65,69],[50,57,62,65],[43,50,55,59]],[72,76,79,76,77,81,null,77,74,77,81,77,71,74,79,null],"guitar"),
P("风穿过岛屿",76,[[55,62,67,71],[52,59,64,67],[48,55,60,64],[50,57,62,66]],[79,81,83,null,76,79,78,null,76,72,74,76,78,null,74,71],"flute"),
P("玻璃海的梦",60,[[46,53,58,62],[43,50,55,58],[51,58,63,67],[53,60,65,69]],[82,null,77,74,79,null,74,70,75,79,82,null,81,77,72,null],"harp"),
P("写给明天",80,[[53,60,65,69],[48,55,60,64],[50,57,62,65],[46,53,58,62]],[77,79,81,null,79,76,72,null,74,77,81,84,82,81,77,null],"piano"),
P("星星的口袋",88,[[48,55,60,64],[52,59,64,67],[45,52,57,60],[43,50,55,59]],[84,79,76,null,83,79,76,74,81,76,72,null,79,74,71,null],"box"),
P("暮色邮局",64,[[50,57,62,65],[46,53,58,62],[41,48,53,57],[45,52,57,61]],[74,null,77,76,74,70,null,72,69,null,72,77,76,73,69,null],"cello"),
P("归航的灯",72,[[48,55,60,64],[43,50,55,59],[45,52,57,60],[41,48,53,57]],[72,76,79,null,74,71,67,null,69,72,76,81,77,76,72,null],"harp")
];
export function createMusic(context,destination){
let index=0,step=0,next=0,timer=null,active=false,voices=new Set();const bus=context.createGain();bus.gain.value=.28;bus.connect(destination);
const delay=context.createDelay(.6),wet=context.createGain(),feedback=context.createGain();delay.delayTime.value=.29;wet.gain.value=.19;feedback.gain.value=.23;bus.connect(delay);delay.connect(wet).connect(destination);delay.connect(feedback).connect(delay);
const timbres={piano:[[1,1],[2,.35],[3,.13],[4.01,.07]],guitar:[[1,1],[2,.42],[3,.23],[5,.08]],harp:[[1,1],[2,.24],[3,.12],[4,.04]],box:[[1,1],[2.76,.18],[5.4,.07]],flute:[[1,1],[2,.12],[3,.045]],cello:[[1,1],[2,.55],[3,.28],[4,.14],[5,.08]],pad:[[1,1],[2,.18],[3,.06]]};
function note(midi,time,duration,volume,kind="piano"){if(midi==null)return;const sustained=["flute","cello","pad"].includes(kind);const attack=sustained?Math.min(.22,duration*.2):.012;for(const [ratio,amp] of timbres[kind]){const osc=context.createOscillator(),g=context.createGain();osc.frequency.value=440*2**((midi-69)/12)*ratio;g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume*amp),time+attack);if(sustained)g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume*amp*.65),time+duration*.75);g.gain.exponentialRampToValueAtTime(.0001,time+duration);osc.connect(g).connect(bus);voices.add(osc);osc.onended=()=>{voices.delete(osc);osc.disconnect();g.disconnect()};osc.start(time);osc.stop(time+duration+.02)}}
function tick(){if(!active||context.state!=="running")return;if(next<context.currentTime)next=context.currentTime+.06;const p=pieces[index],beat=60/p.bpm;while(next<context.currentTime+.18){const bar=Math.floor(step/4)%32,section=Math.floor(bar/8),pos=step%4;const chord=p.chords[(bar+(section===2?1:0))%4];const intro=section===0&&bar<4,outro=section===3&&bar>=28;const scale=outro?.55:section===2?.9:.72;if(pos===0){note(chord[0]-12,next,beat*3.8,.075*scale,"cello");for(const n of chord)note(n,next,beat*3.8,.018*scale,"pad")}note(chord[(pos+(section===2?1:0))%4]+12,next,beat*1.65,.045*scale,p.lead==="harp"?"guitar":"harp");if(!intro){let m=p.melody[(step+(section===2?4:0))%16];if(m!=null&&section===2&&pos===3)m-=12;note(m,next,beat*(p.lead==="cello"?2.5:1.65),.085*scale,p.lead);if(section===2&&pos===0)note(chord[2]+12,next+beat*.5,beat*1.4,.025,"piano")}step=(step+1)%128;next+=beat}}
function stop(){active=false;clearInterval(timer);timer=null;for(const v of voices){try{v.stop()}catch{}}voices.clear()}
return {play(){if(active)return;active=true;next=context.currentTime+.08;timer=setInterval(tick,50);tick()},pause:stop,select(i){const was=active;stop();index=(i+pieces.length)%pieces.length;step=0;if(was)this.play()},get index(){return index}}
}
