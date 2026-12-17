import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const s=fs.readFileSync('docs/clay/assets/index-oRlRMaxT.js','utf8');
const extract=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j)};
const ctx=vm.createContext({Float32Array,Uint8Array,Int32Array,Math,JSON,structuredClone,console});
vm.runInContext(extract('function whaleInspect','let whaleReview')+';globalThis.inspect=whaleInspect;globalThis.quality=whaleQuality;',ctx);
const grid=()=>new Float32Array(8**3).fill(-1);
let f=grid();assert.equal(ctx.inspect({field:f}).voxels,0);
f[219]=1;f[220]=1;f[438]=1;let q=ctx.inspect({field:f});assert.equal(q.components,2);assert.equal(q.largest,2);assert.equal(q.detached,1);assert.equal(q.silhouettes.length,3);
f=grid();f[7]=1;f[8]=1;assert.equal(ctx.inspect({field:f}).components,2,'row wrap must not connect');
const html=fs.readFileSync('docs/clay/index.html','utf8');for(const id of ['whale-replay','whale-learn','whale-review','whale-test'])assert(s.includes('id="'+id+'"')&&s.includes('#'+id),id);
assert(html.includes('index-oRlRMaxT.js'));
console.log('PASS: empty grid, disconnected geometry, row boundaries, UI wiring');

const scores=(value=9)=>Object.fromEntries(
  ['identity','proportion','face','surface','color','allAngles'].map(key=>[key,value])
);
const solid={voxels:10,components:1,edge:0,detached:0};
const broken={...solid,components:2,detached:2};
const model={report:solid},plan={parts:[[0]],name:'企鹅'};
async function refine(answers,{enabled=true,initial=model}={}){
  const replies=[...answers];
  const env=vm.createContext({
    whaleInspect:m=>m.report,
    whaleSolidPass:r=>r.voxels>0&&r.components===1&&r.edge===0,
    whaleQuality:r=>1-r.detached/r.voxels,
    whaleReview:enabled,whaleRounds:1,whaleReference:null,
    whaleRenderViews:()=>'',whaleSegmentation:()=>'',whaleNames:()=>[],
    whaleCloud:async()=>{if(!replies.length)throw Error('no reply');return replies.shift()},
    Xd:Array.isArray,whaleBuild:()=>model,
  });
  vm.runInContext(extract('const whaleVisualKeys','let whaleKey=')+';globalThis.refine=whaleRefine;',env);
  return env.refine('捏只企鹅',plan,initial);
}
assert.equal((await refine([{parts:null,approved:true,scores:scores(8)}])).visualStatus,'passed');
assert.equal((await refine([{parts:null,approved:false,scores:scores()}])).visualStatus,'rejected');
assert.equal((await refine([{parts:null,approved:true,scores:{...scores(),face:7}}])).visualStatus,'rejected');
assert.equal((await refine([{parts:null,approved:true,scores:{face:9}}])).visualStatus,'rejected');
assert.equal((await refine([])).visualStatus,'unreviewed');
assert.equal((await refine([],{enabled:false})).visualStatus,'unreviewed');
for(const accept of [true,false]){
  const result=await refine([{parts:[[1]],approved:true,scores:scores()},{
    accept,before:scores(7),after:scores(),
  }],{initial:{report:broken}});
  assert.equal(result.report.components,1);
  assert.equal(result.visualStatus,accept?'passed':'rejected',
    'a geometry repair cannot turn an independent visual rejection into a pass');
}
console.log('PASS: vision verdict, low/missing scores, disabled/unavailable reviewer, repair rejection');
