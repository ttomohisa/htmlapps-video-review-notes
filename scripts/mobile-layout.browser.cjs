'use strict';
// Focused native layout test. Only synthetic data; no clipboard/camera/permission use.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const cfg={"slug": "video-review-notes", "bp": 620, "nav": null};
const evidence=path.resolve('test-results/mobile-layout');
async function bounds(locator,width,height,label,vertical=true){const r=await locator.boundingBox();assert.ok(r&&r.x>=-1&&r.x+r.width<=width+1&&(!vertical||(r.y>=-1&&r.y+r.height<=height+1)),label+': bounds '+JSON.stringify(r));}
// Check rendered geometry, including clipping by an ancestor (isVisible alone misses it).
async function auditHeader(page, label) {
  const expectedVersion = require('../app.config.json').version;
  assert.equal(await page.locator('header #versionBadge, header .version-badge, .app-header .version').count(), 0);
  const appFooter = page.locator('[data-bk-footer]');
  assert.ok((await appFooter.textContent()).includes('v' + expectedVersion));
  assert.equal(await page.locator('[data-bk-about] [data-bk-info]').getAttribute('data-version'), expectedVersion);
}

async function main(){fs.mkdirSync(evidence,{recursive:true});const browser=await chromium.launch();
try{const cases=[];for(const language of ['ja','en'])for(const [width,height]of [[1360,900],[cfg.bp+1,568],[cfg.bp,568],[320,568], [360,640], [390,844],[393,252]])cases.push({file:'dist/index.html',language,width,height});cases.push({file:'dist/index.self-extract.html',language:'en',width:360,height:640},{file:cfg.slug+'.html',language:'ja',width:1360,height:900});
for(const {file,language,width,height}of cases){const context=await browser.newContext({viewport:{width,height},locale:language,reducedMotion:'reduce'}),page=await context.newPage(),errors=[],requests=[],label=`${file} ${language} ${width}x${height}`;
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
try{await page.goto(pathToFileURL(path.resolve(file)).href);await page.locator('#helpButton').waitFor();
await page.waitForFunction(()=>/^\d+\.\d+\.\d+$/.test(document.querySelector('#buildVersion').textContent));
if(await page.locator('html').getAttribute('lang')!==language)await page.locator('#languageButton').click();
assert.equal((await page.locator('[data-i18n="localBadge"]').textContent()).trim(),language==='ja'?'完全ローカル処理':'Fully local processing');assert.equal(await page.locator('.local-badge').isVisible(),page.viewportSize().width > 820 && (width>cfg.bp),label+': local badge visibility');if (await page.locator('.local-badge').isVisible())await bounds(page.locator('.local-badge'),width,height,label,false);
assert.equal(await page.locator('body > footer').isVisible(),page.viewportSize().width > 820,label+': informational footer');
if(cfg.slug==='video-review-notes'){
 assert.equal(await page.locator('#chooseVideoFileButton').isVisible(),width<=cfg.bp,label+': file alternative visibility');
 // 659-byte, 96x64, one-second solid-green WebM generated with FFmpeg, no audio.
 await page.locator(width<=cfg.bp ? '#videoFileInput' : '#videoInput').setInputFiles({name:'synthetic-green.webm',mimeType:'video/webm',buffer:Buffer.from('GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAJjEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggJN7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAj0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIaUCG/cLBFd+cgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QL68IA4JCwgWC6gUCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WIaUCG/cLBFd9nyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjAwMDAwMDAwMAAfQ7Z1QKTngQCjv4EAAICQAwCdASpgAEAAAEcIhYWIhYSIAgICdPJOQRddHsWdOnTp06b4AP79nahN2Hf/774f/33w//vvh/koAKOWgQDIANEBAAEQEAAYABhYL/QACIUoAKOWgQGQANEBAAEQEAAYABhYL/QACIUoAKOWgQJYANEBAAEQEAAYABhYL/QACIUoAKOWgQMgANEBAAEQEAAYABhYL/QACIUoABxTu2uRu4+zgQC3iveBAfGCAaPwgQM=','base64')});
 await page.waitForFunction(()=>{const v=document.querySelector('#video');return v.readyState>=2&&v.videoWidth===96&&!document.querySelector('#playButton').disabled;});
 assert.equal(await page.locator('#fileName').textContent(),'synthetic-green.webm');await bounds(page.locator('.transport'),width,height,label,false);
 for(const id of ['replaceVideoButton','replaceVideoFileButton','removeVideoButton']) {const el=page.locator('#'+id),expected=id!=='replaceVideoFileButton'||width<=cfg.bp;assert.equal(await el.isVisible(),expected,label+': '+id+' visibility');if(expected)await bounds(el,width,height,label,false);}
}else if(cfg.slug==='local-form-builder'){
 await page.locator('#addFirstFieldButton').click();await page.locator('[data-quick-add-type="text"]').click();await page.waitForFunction(()=>document.querySelector('#fieldCount').textContent==='1');
 assert.equal(await page.locator('#quickAddPanel').isVisible(),false);
}else{
 await page.locator('#sampleButton').click();await page.locator('#previewCanvasWrap').waitFor();await page.waitForFunction(()=>!document.querySelector('[data-mobile-key="axis"]').disabled);
 assert.ok(await page.locator('#graphCanvas').evaluate(c=>c.width>0&&c.height>0));
}
if(cfg.nav){assert.equal(await page.locator(cfg.nav).isVisible(),width<=cfg.bp,label+': functional navigation');if(width<=cfg.bp)await bounds(page.locator(cfg.nav),width,height,label);}
for(const w of [821,820,cfg.bp+1,cfg.bp,width]){await page.setViewportSize({width:w,height});assert.equal(await page.locator('body > footer').isVisible(),page.viewportSize().width > 820,label+': footer resize');}
await page.evaluate(()=>scrollTo({left:0,top:0,behavior:'instant'}));await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+': page width');if(cfg.nav&&width<=cfg.bp)await bounds(page.locator(cfg.nav),width,height,label);
await auditHeader(page, label);
        if (file === 'dist/index.html' && [320,360,390,1360].includes(width)) await page.screenshot({path:path.join(evidence, `${language}-${width}-main.png`)});
        await page.locator('#helpButton').click();
        const visibleHelpText = await page.locator('#helpDialog').innerText();
        assert.doesNotMatch(visibleHelpText, /(?:EN\s*\/\s*JA|JA\s*[\/／]\s*EN|ヘッダーのEN|Use EN in the header)/, label + ': redundant language instructions removed');
        assert.doesNotMatch(visibleHelpText, /表示言語を変更しても|Changing the interface language preserves/i, label + ': redundant language guidance removed');
const body=page.locator('#helpDialog .dialog-body'),details=page.locator('#helpDialog [data-bk-about]');
assert.equal(await page.locator('main #buildVersion').count(),0);assert.ok(await body.evaluate(e=>e.lastElementChild.matches('[data-bk-about]')));
for(const id of ['buildVersion','builtAt','dependencyCount'])assert.equal(await page.locator('#'+id).count(),1);
assert.match(await page.locator('#builtAt').textContent(),/^\d{4}-\d\d-\d\d \d\d:\d\d UTC$/);assert.match(await page.locator('#dependencyCount').textContent(),/^\d+$/);
assert.equal(await details.evaluate(e=>e.open),false);const summary=details.locator(':scope > summary');await summary.scrollIntoViewIfNeeded();await summary.focus();await page.keyboard.press('Enter');assert.equal(await details.evaluate(e=>e.open),true);assert.equal(await page.locator('#helpDialog').isVisible(),true,label+': keyboard summary remains inside Help');
await body.evaluate(e=>{e.scrollTop=e.scrollHeight;});
await page.locator('#dependencyCount').scrollIntoViewIfNeeded();
const last=await page.locator('#dependencyCount').evaluate(el=>{const r=el.getBoundingClientRect();let top=0,bottom=innerHeight;for(let p=el.parentElement;p;p=p.parentElement)if(/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowY)){const b=p.getBoundingClientRect();top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom);}return{top:r.top,bottom:r.bottom,clipTop:top,clipBottom:bottom};});
assert.ok(last.top>=last.clipTop-1&&last.bottom<=last.clipBottom+1,label+': final build item reachable '+JSON.stringify(last));assert.ok(await body.evaluate(e=>e.scrollWidth<=e.clientWidth+1),label+': Help width');await bounds(page.locator('#helpDialog .dialog-header'),width,height,label);
if(file==='dist/index.html'&&[1360,320].includes(width))await page.screenshot({path:path.join(evidence,`${language}-${width}.png`)});
const box=await page.locator('#helpDialog').boundingBox(),point=[[1,1],[width-1,1],[1,height-1],[width-1,height-1]].find(([x,y])=>x<box.x||x>box.x+box.width||y<box.y||y>box.y+box.height);assert.ok(point,label+': genuine backdrop');const y=await page.evaluate(()=>scrollY);await page.mouse.move(...point);await page.mouse.wheel(0,400);await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>scrollY),y,label+': background locked');
await page.keyboard.press('Escape');assert.equal(await page.locator('#helpDialog').isVisible(),false);await page.locator('#languageButton').click();await page.locator('#languageButton').click();assert.equal(await page.locator('#buildVersion').count(),1);assert.match(await page.locator('#builtAt').textContent(),/^\d{4}-/);await page.locator('#helpButton').click();await page.locator('#closeHelpButton').click();assert.equal(await page.locator('#helpDialog').isVisible(),false);
assert.deepEqual(errors,[],label+': console errors');assert.deepEqual(requests,[],label+': runtime requests');console.log('PASS '+label);
}catch(e){await page.screenshot({path:path.join(evidence,'failure.png')}).catch(()=>{});throw new Error(label+': '+e.message,{cause:e});}finally{await context.close();}}
}finally{await browser.close();}}
main().catch(e=>{console.error(e);process.exitCode=1;});
