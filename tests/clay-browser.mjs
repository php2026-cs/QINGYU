import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1280,height:900}});
const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));
const parts=[[0,-.2,0,.35,.42,.3,'#222222'],[0,.35,0,.29,.29,.28,'#222222'],[0,-.18,.22,.24,.32,.12,'#ffffff'],[-.11,.39,.25,.045,.06,.04,'#ffffff'],[.11,.39,.25,.045,.06,.04,'#ffffff'],[0,.29,.29,.08,.04,.06,'#ff9900','cone',[90,0,0]]];
await page.route('https://api.deepseek.com/**',async route=>{if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'}});const body=route.request().postDataJSON();requests.push(body);const q=body.messages.at(-1).content;const result=Array.isArray(q)&&q.some(x=>x.type==='image_url')?{reply:'多视角审查完成',parts:null}:{reply:'企鹅',name:'测试企鹅',parts,strokes:[]};await route.fulfill({json:{choices:[{message:{content:JSON.stringify(result)}}]},headers:{'access-control-allow-origin':'*'}})});
await page.goto(process.env.CLAY_URL||'http://127.0.0.1:8765/clay/',{waitUntil:'domcontentloaded'});
await page.waitForSelector('#tags button',{timeout:60000});
await page.evaluate(()=>{document.querySelector('#tags button').click()});
if(!await page.locator('#whale-key').count()){await page.keyboard.press('KeyE');}
await page.locator('#panel .close').click();
await page.locator('#clay-ai-settings').waitFor({state:'visible'});
await page.locator('#clay-ai-settings').click();
await page.locator('#whale-key').waitFor({state:'visible'});
await page.locator('#whale-key').fill('mock-test-key');
await page.locator('#whale-save').click();
await page.locator('#q').fill('制作企鹅');
await page.locator('#send').click();
await page.locator('#use').waitFor({state:'visible',timeout:120000});
assert(requests.length>=2,'generation and review requests');
assert(requests.some(r=>Array.isArray(r.messages.at(-1).content)&&r.messages.at(-1).content.some(x=>x.type==='image_url'&&x.image_url.url.startsWith('data:image/jpeg'))),'rendered image sent');
await page.locator('#use').click();
await page.waitForTimeout(2000);
await page.screenshot({path:'clay-browser.png'});
assert.equal(errors.length,0,errors.join('\n'));
console.log('PASS Chromium WebGL, mock generation, rendered image feedback, editor');
}finally{await browser.close()}
