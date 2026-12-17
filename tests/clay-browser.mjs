import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CLAY_CHROMIUM_PATH,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const cases=[
  {name:'approved',approved:true,face:9,status:'passed',label:'AI 初稿视觉验收通过',button:'接手示范'},
  {name:'rejected',approved:false,face:9,status:'rejected',label:'视觉未通过 · 可编辑草稿',button:'打开草稿继续捏'},
  {name:'low-score',approved:true,face:7,status:'rejected',label:'视觉未通过 · 可编辑草稿',button:'打开草稿继续捏'},
];
try{
for(const fixture of cases) for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
const suffix=fixture.name+"-"+viewport.width;
const page=await browser.newPage({viewport});
await page.context().tracing.start({screenshots:true,snapshots:true});
try{
const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));
const parts=[[0,0,0,.4,.45,.35,'#222222'],[0,.29,0,.29,.29,.28,'#222222'],[0,-.12,.22,.24,.28,.14,'#ffffff'],[-.11,.32,.22,.06,.06,.07,'#ffffff'],[.11,.32,.22,.06,.06,.07,'#ffffff'],[0,.22,.25,.08,.06,.09,'#ff9900']];
await page.route('https://api.deepseek.com/**',async route=>{if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'}});const body=route.request().postDataJSON();requests.push(body);const q=body.messages.at(-1).content;const result=Array.isArray(q)&&q.some(x=>x.type==='image_url')?{reply:'多视角审查完成',parts:null,approved:fixture.approved,scores:{identity:9,proportion:9,face:fixture.face,surface:9,color:9,allAngles:9}}:{reply:'企鹅',name:'测试企鹅',parts,strokes:[]};await route.fulfill({json:{choices:[{message:{content:JSON.stringify(result)}}]},headers:{'access-control-allow-origin':'*'}})});
await page.goto(process.env.CLAY_URL||'http://127.0.0.1:8765/clay/',{waitUntil:'domcontentloaded'});
await page.waitForSelector('#tags button',{timeout:60000});
await page.evaluate(()=>{document.querySelector('#tags button').click()});
if(!await page.locator('#whale-key').count()){await page.keyboard.press('KeyE');}
await page.locator('#whale-config').click();
await page.locator('#whale-key').waitFor({state:'visible'});
await page.locator('#whale-key').fill('mock-test-key');
await page.locator('#whale-rounds').selectOption('1');
await page.locator('#whale-save').click();
await page.locator('#whale-config-back').click();
assert.equal(await page.locator('#whale-key').isVisible(),false);
assert.equal(await page.locator('#clay-ai-settings').count(),0);
await page.locator('#q').fill('制作企鹅');
await page.locator('#send').click();
await page.locator('#use').waitFor({state:'visible',timeout:120000});
assert.equal(requests.length,2,'one generation and one review, no repair');
const chatStatus=page.locator('#whale-visual-status');
assert.equal(await chatStatus.getAttribute('data-visual-status'),fixture.status);
assert.equal(await chatStatus.innerText(),fixture.label);
assert.equal(await page.locator('#use').innerText(),fixture.button);
assert(requests.some(r=>Array.isArray(r.messages.at(-1).content)&&r.messages.at(-1).content.filter(x=>x.type==='image_url'&&x.image_url.url.startsWith('data:image/')).length===3),'overview, close-up and segmentation sent together');
await page.locator('#use').click();
const editorStatus=page.locator('#clay-editor-visual-status');
await editorStatus.waitFor({state:'visible'});
assert.equal(await editorStatus.getAttribute('data-visual-status'),fixture.status);
assert.equal(await editorStatus.innerText(),fixture.label);
await page.locator('#finish').waitFor({state:'visible'});
await page.screenshot({path:'clay-browser-'+suffix+'.png'});
assert.equal(errors.length,0,errors.join('\n'));
console.log('PASS Chromium WebGL visual verdict chat + editor:',suffix);
}finally{await page.screenshot({path:'clay-final-'+suffix+'.png'}).catch(()=>{});await page.context().tracing.stop({path:'clay-trace-'+suffix+'.zip'});await page.close()}}
}finally{await browser.close()}
