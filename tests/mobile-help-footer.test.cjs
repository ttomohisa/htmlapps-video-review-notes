'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.REVIEW_APP_SOURCE||process.env.FORM_BUILDER_HTML||process.env.APP_HTML||path.join(__dirname,'../src/index.template.html'),'utf8');
test('hide only the informational page footer at the existing phone breakpoint',()=>{assert.ok(html.includes('@media (max-width: 620px) { body > footer { display: none; } }'));assert.match(html,/localBadge\s*:\s*'Fully local processing'/);});
test('build metadata stays unique, populated, and last in Help',()=>{
  const help=html.match(/<dialog id="helpDialog"[^]*?<\/dialog>/)[0];
  assert.match(help,/<details class="build-details" data-bk-about>[^]*?data-bk-copy[^]*?<\/details>\s*<\/div>\s*<\/dialog>$/);
  for(const id of ['buildVersion','builtAt','dependencyCount']){
    assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
    assert.ok(help.includes('id="'+id+'"'));
  }
  const version=JSON.parse(fs.readFileSync(path.join(__dirname,'../app.config.json'),'utf8')).version;
  const source=process.env.REVIEW_APP_SOURCE||process.env.FORM_BUILDER_HTML||process.env.APP_HTML||'src/index.template.html';
  if(path.basename(source)==='index.template.html'){
    assert.ok(help.includes('<dd id="buildVersion"><!--BK:VERSION--></dd>'));
    assert.ok(help.includes('<dd id="builtAt"><!--BK:TIME--></dd>'));
  }else{
    assert.ok(help.includes('<dd id="buildVersion">'+version+'</dd>'));
    const stamp=help.match(/<dd id="builtAt">(\d{4}-\d\d-\d\d \d\d:\d\d UTC)<\/dd>/);
    assert.ok(stamp && help.includes('data-built="'+stamp[1]+'"'));
    assert.ok(help.includes('data-version="'+version+'"'));
    assert.ok(!html.includes('<!--BK:'));
  }
  assert.match(html,/\$\('#dependencyCount'\)\.textContent\s*=/);
});
test('keyboard activation inside Help is not mistaken for backdrop click',()=>{assert.match(html,/helpDialog\.addEventListener\('click',\s*event\s*=>\s*\{\s*if\s*\(event\.target\s*!==\s*helpDialog\)\s*return;/);});
