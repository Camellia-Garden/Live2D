// Included in the classic-script bundle by build-widget.cjs.
async function mount(){
 const id='camellia-fox';
 if(document.getElementById(id))return;
 const opts=script.dataset;
 const number=(v,def,min,max)=>v&&Number.isFinite(+v)?Math.max(min,Math.min(max,+v)):def;
 const width=number(opts.width,270,120,620),mobile=number(opts.mobileWidth,136,0,320);
 const side=opts.side==='right'?'right':'left';
 const gap=number(opts.gap,32,0,320),mobileGap=number(opts.mobileGap,12,0,160);
 const host=document.createElement('div');
 host.id=id;
 host.style.cssText='all:initial;position:fixed;bottom:0;'+side+':0;z-index:'+Math.round(number(opts.zIndex,80,0,2147483647))+';pointer-events:none;display:block;line-height:0;isolation:isolate;';
 const root=host.attachShadow({mode:'open'});
 const style=document.createElement('style');
 style.textContent=`
  :host{${side}:min(${gap}px,35vw)!important}
  @media(max-width:660px){:host{${side}:min(${mobileGap}px,35vw)!important}}
  .stage{position:relative;width:min(${width}px,42vw,68vh);aspect-ratio:1/.814;overflow:hidden;pointer-events:none}
  canvas{width:100%;height:auto;aspect-ratio:2/3;display:block;position:absolute;inset:0 auto auto 0}
  button{position:absolute;bottom:8px;${side}:7px;pointer-events:auto;width:25px;height:25px;border:1px solid #a27f705c;border-radius:50%;background:#fff9f3e8;color:#765045;line-height:1;font:17px/1 sans-serif;padding:0;cursor:pointer;opacity:.6;transition:opacity .2s}
  .stage[hidden]{display:none}
  .stage[hidden]+button{opacity:.9;font-size:16px;width:32px;height:32px}
  @media(hover:hover){.stage:not([hidden]):not(.near)+button:not(:focus):not(:hover){opacity:0;pointer-events:none}}
  button:hover,button:focus-visible{opacity:1}
  @media(max-width:660px){.stage{width:min(${mobile}px,40vw,46vh)}button{bottom:4px;${side}:3px;width:22px;height:22px}${mobile===0?':host{display:none!important}':''}}
  @media print{:host{display:none!important}}
 `;
 const stage=document.createElement('div'),canvas=document.createElement('canvas'),toggle=document.createElement('button');
 stage.className='stage';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','小狐仙');
 stage.append(canvas);toggle.type='button';toggle.hidden=true;
 root.append(style,stage,toggle);document.body.append(host);
 const controller=new AbortController(),{signal}=controller;
 let runtime,themeObserver,sizeObserver,raf=0,last,disposed=false;
 function destroy(){
  if(disposed)return;
  disposed=true;controller.abort();cancelAnimationFrame(raf);
  themeObserver?.disconnect();sizeObserver?.disconnect();
  host.remove();runtime?.release();
 }
 host.destroy=destroy;
 try{
  const state={time:0,outfit:0,paused:false};
  function binary(s){
   if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);
   const data=atob(s),out=new Uint8Array(data.length);
   for(let i=0;i<data.length;i++)out[i]=data.charCodeAt(i);
   return out;
  }
  const {moc,textures,clips}=assets();
  const images=await Promise.all(textures.map(async data=>{
   const blob=new Blob([binary(data)],{type:'image/png'});
   if(typeof createImageBitmap==='function')return createImageBitmap(blob,{premultiplyAlpha:'none'});
   const img=new Image();img.src=URL.createObjectURL(blob);
   try{await img.decode();return img}finally{URL.revokeObjectURL(img.src)}
  }));
  if(disposed||!host.isConnected){images.forEach(i=>i.close?.());destroy();return;}
  runtime=createFox({canvas,core,bytes:binary(moc).buffer,images,clips,state,controls:null,signal});
  images.forEach(i=>i.close?.());
  runtime.applyMotion(0);
  function theme(){
   const mode=opts.theme;
   const night=mode==='night'||(mode!=='day'&&(
    document.body.classList.contains('night-mode')||document.documentElement.classList.contains('dark')||
    [document.body,document.documentElement].some(el=>['dark','night'].includes(el.dataset.theme))
   ));
   const next=night?1:0;
   if(host.dataset.outfit&&next===state.outfit)return;
   state.outfit=next;host.dataset.outfit=next?'night':'day';
   if(!state.paused)runtime.update();
  }
  themeObserver=new MutationObserver(theme);
  for(const el of [document.documentElement,document.body,script])themeObserver.observe(el,{attributes:true,attributeFilter:['class','data-theme']});
  theme();
  const interval=1000/number(opts.fps,30,15,60);
  function frame(now){
   if(!host.isConnected){destroy();return}
   if(last==null||now-last>=interval-.6){
    const dt=last==null?0:Math.min(.1,Math.max(0,(now-last)/1000));
    last=now;runtime.advance(dt);
   }
   raf=requestAnimationFrame(frame);
  }
  function sync(){
   if(!host.isConnected){destroy();return}
   const paused=document.hidden||stage.hidden||!stage.clientWidth;
   if(paused===state.paused&&raf)return;
   state.paused=paused;cancelAnimationFrame(raf);last=null;raf=0;
   if(!paused){runtime.update();raf=requestAnimationFrame(frame)}
  }
  function collapse(hidden){
   stage.hidden=hidden;toggle.textContent=hidden?'✿':'×';
   toggle.title=hidden?'显示小狐仙':'收起小狐仙';
   toggle.setAttribute('aria-label',toggle.title);toggle.setAttribute('aria-expanded',String(!hidden));
   sync();
  }
  toggle.addEventListener('click',()=>collapse(!stage.hidden),{signal});
  document.addEventListener('visibilitychange',sync,{signal});
  window.addEventListener('pointermove',e=>{
   if(state.paused||e.pointerType==='touch')return;
   const r=stage.getBoundingClientRect();
   stage.classList.toggle('near',e.clientX>=r.left-12&&e.clientX<=r.right+12&&e.clientY>r.top-12);
  },{passive:true,signal});
  window.addEventListener('click',e=>{
   if(state.paused||e.defaultPrevented||!e.isTrusted||e.target===host||
      e.target.closest?.('a,button,input,textarea,select,summary,label,[role="button"],[contenteditable]'))return;
   const r=stage.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
   runtime.hit(e,name=>runtime.acting.play(name));
  },{passive:true,signal});
  sizeObserver=new ResizeObserver(sync);sizeObserver.observe(stage);
  canvas.addEventListener('webglcontextlost',()=>{destroy()},{signal,once:true});
  toggle.hidden=false;collapse(false);host.dataset.ready='true';
 }catch(error){destroy();console.warn('[小狐仙] 加载失败',error)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
else mount();
