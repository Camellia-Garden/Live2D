import {createFox} from './renderer.js';
// Local inspection renderer for this model's normal, unmasked ArtMeshes.
// Cubism Core evaluates the genuine MOC3; no image-based imitation is used.
const status=document.querySelector('#status'), canvas=document.querySelector('canvas');
const state={time:0,outfit:0,paused:false,loaded:false,frames:0};
try {
  const base='../model/export/';
  const checked=async url=>{const r=await fetch(url);if(!r.ok)throw Error(`${r.status}: ${url}`);return r;};
  const setting=await(await checked(base+'FoxSpirit.model3.json')).json();
  const bytes=await(await checked(base+setting.FileReferences.Moc)).arrayBuffer();
  const core=Live2DCubismCore;
  const images=await Promise.all(setting.FileReferences.Textures.map(async file=>{
    const img=new Image();img.src=base+file;await img.decode();return img;
  }));
  const secondary=await(await checked(base+'motions/secondary.json')).json();
  const load=async({File})=>{
    const clip=await(await checked(base+File)).json();
    clip.tracks=secondary[File.split('/').pop().replace('.motion3.json','')]||{};
    return clip;
  };
  const clips=Object.fromEntries(await Promise.all(Object.entries(setting.FileReferences.Motions)
    .map(async ([name,list])=>[name,await Promise.all(list.map(load))])));
  const runtime=createFox({canvas,core,bytes,images,clips,state,controls:document});
  const {moc,model,d,p,acting,apply,applyMotion,render,set,update}=runtime;
  window.foxDiagnostics=runtime.diagnostics;
  const pause=value=>{state.paused=value;document.querySelector('#pause').textContent=value?'继续动作':'暂停动作';document.querySelector('#pause').setAttribute('aria-pressed',String(value));};
  const outfit=value=>{state.outfit=value===1?1:0;document.body.classList.toggle('night',state.outfit===1);document.querySelector('#day').setAttribute('aria-pressed',String(state.outfit===0));document.querySelector('#night').setAttribute('aria-pressed',String(state.outfit===1));update();};
  document.querySelector('#day').onclick=()=>outfit(0);document.querySelector('#night').onclick=()=>outfit(1);document.querySelector('#pause').onclick=()=>pause(!state.paused);
  for(const [id,params]of Object.entries({eyes:['ParamEyeLOpen','ParamEyeROpen'],head:['ParamAngleZ'],body:['ParamBodyAngleZ'],breath:['ParamBreath'],tail:['ParamTailSway']}))document.querySelector('#'+id).oninput=e=>{pause(true);params.forEach(p=>set(p,+e.target.value));update();};
  const snapshot=()=>({time:state.time,outfit:state.outfit,parameters:Object.fromEntries(p.ids.map((id,i)=>[id,p.values[i]])),drawables:d.ids.map((id,i)=>({id,opacity:d.opacities[i],vertices:Array.from(d.vertexPositions[i])}))});
  function play(name,variant){acting.play(name,true,variant);pause(false);}
  function sampleAction(name,t,variant){pause(true);state.time=t;apply(acting.sample(name,t,variant));update();}
  for(const button of document.querySelectorAll('[data-act]'))button.onclick=()=>play(button.dataset.act);
  const follow=document.querySelector('#follow'),auto=document.querySelector('#auto');
  const half=document.querySelector('#half');
  half.checked=new URLSearchParams(location.search).get('view')==='half';
  half.onchange=()=>canvas.parentElement.classList.toggle('half',half.checked);
  half.onchange();
  follow.onchange=()=>acting.follow=follow.checked;auto.onchange=()=>acting.auto=auto.checked;
  canvas.addEventListener('click',e=>runtime.hit(e,play));
  window.fox={acting,play,sampleAction,state,model,moc,core,setting,pause,outfit,snapshot,render,setParameters(values){pause(true);Object.entries(values).forEach(([id,v])=>set(id,v));update();},seek(t,variant){pause(true);state.time=t;applyMotion(t,variant);update();},info:{mocBytes:bytes.byteLength,coreVersion:core.Version.csmGetVersion?.()??core.Version.csmGetVersion,drawableCount:d.count,parameterCount:p.count,maskCounts:Array.from(d.maskCounts),canvas: {...model.canvasinfo}}};
  new ResizeObserver(()=>{if(state.paused)render()}).observe(canvas);
  applyMotion(0);update();state.loaded=true;status.textContent='移动鼠标看她的视线，点脸试试眨眼。';
  // rAF reports the frame timestamp, which can precede initialization.
  // Start from its own clock so the first sample never precedes frame zero.
  let last;
  function frame(now){
    const dt=last===undefined?0:Math.max(0,Math.min((now-last)/1000,.1));
    last=now;
    if(!state.paused)runtime.advance(dt);
    state.frames++;requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}catch(error){status.textContent='加载失败：'+error.message;status.style.color='#ce5c58';console.error(error);window.foxError=error.stack;}
