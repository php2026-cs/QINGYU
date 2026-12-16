// Original procedural instrumental pieces, no external samples.
export const pieces=[
{name:"月光来信",bpm:68,chords:[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,62]],melody:[76,null,74,72,69,null,72,76,77,null,76,72,74,null,71,67]},
{name:"云间小径",bpm:84,chords:[[50,57,62,65],[46,53,58,62],[48,55,60,64],[45,52,57,64]],melody:[74,77,81,null,77,74,72,null,76,79,84,null,81,76,69,null]},
{name:"鲸落星海",bpm:56,chords:[[45,52,57,60],[41,48,53,60],[48,55,60,64],[43,50,55,62]],melody:[69,null,null,72,76,null,74,null,72,null,67,69,71,null,null,67]},
{name:"陶土与晨光",bpm:92,chords:[[48,55,60,64],[53,60,65,69],[50,57,62,65],[43,50,55,59]],melody:[72,76,79,76,77,81,null,77,74,77,81,77,71,74,79,null]}
];
export function createMusic(context,destination){
let index=0,step=0,next=0,timer=null,active=false,voices=new Set();const bus=context.createGain();bus.gain.value=.28;bus.connect(destination);
function note(midi,time,duration,volume,type="sine"){if(midi==null)return;const osc=context.createOscillator(),g=context.createGain();osc.type=type;osc.frequency.value=440*2**((midi-69)/12);g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(volume,time+.035);g.gain.exponentialRampToValueAtTime(.0001,time+duration);osc.connect(g).connect(bus);voices.add(osc);osc.onended=()=>{voices.delete(osc);osc.disconnect();g.disconnect()};osc.start(time);osc.stop(time+duration+.02)}
function tick(){if(!active||context.state!=="running")return;if(next<context.currentTime)next=context.currentTime+.06;const p=pieces[index],beat=60/p.bpm;while(next<context.currentTime+.18){const chord=p.chords[Math.floor(step/4)%4];if(step%4===0){note(chord[0]-12,next,beat*3.8,.10);for(const n of chord)note(n,next,beat*3.7,.035)}note(chord[step%4]+12,next,beat*1.7,.055,"triangle");note(p.melody[step%16],next,beat*1.8,.095);step++;next+=beat}}
function stop(){active=false;clearInterval(timer);timer=null;for(const v of voices){try{v.stop()}catch{}}voices.clear()}
return {play(){if(active)return;active=true;next=context.currentTime+.08;timer=setInterval(tick,50);tick()},pause:stop,select(i){const was=active;stop();index=(i+pieces.length)%pieces.length;step=0;if(was)this.play()},get index(){return index}}
}
