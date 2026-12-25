// node research/react-render-audit/notes/profile.cjs (b60cd73 운영 빌드 전용)
const { chromium } = require('@playwright/test');
const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:3210';
async function run(browser, round) {
  const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  const errors=[];
  await page.addInitScript(()=>{window.__REACT_DEVTOOLS_GLOBAL_HOOK__={supportsFiber:true,inject:()=>1,onCommitFiberRoot(){},onCommitFiberUnmount(){}};});
  let patched=0, blocked=0;
  page.on('pageerror', e=>{errors.push(e.name); console.log(e.name,e.message.match(/Minified React error #\d+|\w+ is not defined|\w+ is not a function/)?.[0],e.stack?.split('\n')[1]?.match(/chunks\/[\w.-]+:\d+:\d+/)?.[0]);});
  page.on('console',m=>{if(m.type()==='error') console.log('console error',m.text().match(/Minified React error #\d+|\w+ is not defined|\w+ is not a function|status of \d+/)?.[0]);});
  await page.route('**/*',async route=>{
    const req=route.request();
    if(!['GET','HEAD'].includes(req.method())) {blocked++; return route.abort();}
    if(!req.url().startsWith(base+'/_next/static/chunks/') || req.resourceType()!=='script') return route.continue();
    const response=await route.fetch();
    assert(response.ok(),new URL(req.url()).pathname);
    const body=await response.text();
    const marker='c.hydrateRoot=function(a,b,c){';
    if(!body.includes(marker) || !body.includes('g=a.r(3177),h=a.r(37173)') || !body.includes('h(f,b,a.actualDuration,a.treeBaseDuration')) return route.fulfill({response});
    patched++;
    const wrap=`window.__samples=[];b=profileReact.createElement(profileReact.Profiler,{id:'home',onRender:(id,phase,actual,base,start,commit)=>window.__samples.push({phase,actual,base,start,commit})},b);`;
    return route.fulfill({contentType:'application/javascript',body:body.replace(marker,'window.__profileReact=g,'+marker+'const profileReact=window.__profileReact;'+wrap)});
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});
  const save=page.getByRole('button',{name:'저장',exact:true});
  await save.first().waitFor({timeout:15000});
  assert.equal(patched,1);
  const captures=[];
  async function capture(action){
    await page.waitForTimeout(750);
    const rows=await page.evaluate(()=>window.__samples.splice(0));
    assert(rows.length>0 && rows.every(r=>Number.isFinite(r.actual)));
    captures.push({action,commits:rows.map(r=>[r.phase,+r.actual.toFixed(2)]),total:+rows.reduce((s,r)=>s+r.actual,0).toFixed(2)});
  }
  await page.waitForFunction(()=>window.__samples?.length>0,null,{timeout:5000});
  await capture('initial');
  const cards=await save.count();
  for(let i=1;i<=2;i++){
    await save.first().click();
    const dialog=page.getByRole('dialog');
    await dialog.waitFor({timeout:5000});
    await capture('open'+i);
    await dialog.getByRole('button',{name:'닫기',exact:true}).click();
    await dialog.waitFor({state:'hidden'});
    await capture('close'+i);
  }
  assert.deepEqual(errors,[]);
  assert.equal(blocked,0);
  console.log(JSON.stringify({round,cards,errors,blocked,captures}));
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {for(let i=1;i<=3;i++) await run(browser,i);} finally {await browser.close();}
})();
