const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const file=path.resolve(__dirname,'../widget/fox-spirit.js'),dir=path.resolve(__dirname,'../checks');
const source=fs.readFileSync(file,'utf8'),local='http://127.0.0.1:18741/widget/demo.html';
const cdn=process.argv[2];
if(cdn&&new URL(cdn).protocol!=='https:')throw Error('Expected an HTTPS script URL');
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1300,height:850}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(m.text().slice(0,240))});
  const ready=()=>p.waitForSelector('#camellia-fox[data-ready="true"]',{timeout:cdn?90000:15000});
  const snap=()=>p.evaluate(()=>{const h=document.getElementById('camellia-fox'),c=h.shadowRoot.querySelector('canvas'),r=c.getBoundingClientRect(),g=c.getContext('webgl');
   const w=c.width,height=Math.round(c.height*.54),pix=new Uint8Array(w*height*4);g.readPixels(0,c.height-height,w,height,g.RGBA,g.UNSIGNED_BYTE,pix);
   let opaque=0;for(let i=3;i<pix.length;i+=4)if(pix[i]>128)opaque++;
   return {w:r.width,h:r.height,opaque:opaque/(w*height),gl:g.getError(),theme:h.dataset.outfit,x:r.x+r.width/2,y:r.y+r.height*.23,instances:document.querySelectorAll('#camellia-fox').length,globals:!!(window.fox||window.Live2DCubismCore||window.foxDiagnostics)}});
  if(!cdn){
   await p.route('**/fox-spirit.js',r=>r.fulfill({contentType:'text/javascript',body:source.replace('runtime.applyMotion(0);','window.__testRuntime=runtime;window.__state=state;runtime.applyMotion(0);')}));
   await p.goto(local);await ready();
   const first=await snap();console.log('standalone',first);
   assert(first.opaque>.2&&first.gl===0&&!first.globals&&first.theme==='day');
   const pose=()=>p.evaluate(()=>({yaw:__testRuntime.acting.pose.yaw,act:__testRuntime.acting.active,t:__state.time}));
   assert.equal(first.x-first.w/2,32);
   await p.mouse.move(12,60);await p.waitForTimeout(780);assert((await pose()).yaw<-.6);
   await p.mouse.click(first.x,first.y);await p.waitForTimeout(250);assert.equal((await pose()).act,'wink');
   const swap=await p.evaluate(async()=>{const m=__testRuntime.model,t=__state.time,a=__testRuntime.acting.clock;document.querySelector('button').click();await Promise.resolve();return [m===__testRuntime.model,t===__state.time,a===__testRuntime.acting.clock,__state.outfit]});
   assert.deepEqual(swap,[true,true,true,1]);assert.equal((await snap()).theme,'night');
   await p.mouse.click(first.x+first.w*.151,first.y-first.h*.153);
   assert.equal((await pose()).act,'surprise');
   await p.addScriptTag({url:new URL('fox-spirit.js',local).href});assert.equal((await snap()).instances,1);
   await p.evaluate(()=>document.getElementById('camellia-fox').shadowRoot.querySelector('button').click());
   const paused=await pose();await p.waitForTimeout(300);assert.equal((await pose()).t,paused.t);
   await p.locator('#camellia-fox button').click();await p.waitForTimeout(300);assert((await pose()).t>paused.t);
   await p.setViewportSize({width:390,height:844});await p.waitForTimeout(350);
   assert.equal((await snap()).w,136);
   assert.equal((await snap()).x-68,12);
   await p.screenshot({path:path.join(dir,'widget-phone.png')});
   await p.evaluate(()=>document.querySelector('#camellia-fox').destroy());
   assert.equal(await p.locator('#camellia-fox').count(),0);
   await p.unrouteAll();
   assert.deepEqual(errors,[]);
  }
  await p.setViewportSize({width:1366,height:870});
  const src=cdn||'https://camelliagarden.top/fox-widget-test.js';
  p.on('response',r=>{if(r.url()===src)console.log('widget',r.status(),r.headers()['content-type'])});
  p.on('requestfailed',r=>{if(r.url()===src)console.warn('widget',r.failure())});
  // Intercept only in this test browser. Never modify the blog on the server.
  await p.route('**/*',async route=>{
   const r=route.request(),u=new URL(r.url());
   if(r.url()===src)return cdn?route.continue():route.fulfill({path:file,contentType:'application/javascript'});
   if(r.method()!=='GET'||u.hostname!=='camelliagarden.top')return route.abort();
   if(r.isNavigationRequest()&&u.pathname==='/'){
    const response=await route.fetch();
    const html=(await response.text()).replace('</head>','<script async src="'+src+'"></script></head>');
    return route.fulfill({response,body:html});
   }
   return route.continue();
  });
  await p.goto('https://camelliagarden.top/',{waitUntil:'domcontentloaded',timeout:60000});await ready();
  await p.waitForSelector('[data-theme-toggle]',{state:'attached',timeout:15000});
  await p.waitForTimeout(900);const day=await snap();console.log('blog',day);
  assert(day.opaque>.2&&!day.gl&&!day.globals&&day.instances===1&&day.theme==='day');
  assert.equal(day.x-day.w/2,32);
  await p.screenshot({path:path.join(dir,'widget-blog-day.png')});
  await p.evaluate(()=>document.querySelector('[data-theme-toggle]').click());
  await p.waitForSelector('#camellia-fox[data-outfit=night]');await p.waitForTimeout(800);
  const night=await snap();assert.equal(night.theme,'night');assert(night.opaque>.2);
  await p.screenshot({path:path.join(dir,'widget-blog-night.png')});
  await p.evaluate(()=>location.hash='posts');await p.waitForTimeout(900);
  console.log('posts',await snap());assert.equal((await snap()).instances,1);
  await p.screenshot({path:path.join(dir,'widget-blog-posts.png')});
  assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
