const clamp=(v,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,v));
const eased=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
const mix=(a,b,w)=>a+(b-a)*w;
const approach=(v,target,dt,tau)=>mix(v,target,1-Math.exp(-dt/tau));
const label={glance:'四处看',wink:'眨单眼',nap:'打瞌睡',peek:'单眼望风',surprise:'小小吃惊'};
function sample(track,t){
 if(!track)return 0;
 for(let i=2;i<track.length;i+=2)if(t<track[i])return mix(track[i-1],track[i+1],eased((t-track[i-2])/(track[i]-track[i-2])));
 return track.at(-1);
}
export function valuesAt(clip,t){
 const {Fps,Duration,Loop}=clip.Meta;
 t=Math.max(0,t);
 const frame=(Loop?t%Duration:Math.min(t,Duration))*Fps;
 const a=Math.floor(frame),w=frame-a,result={};
 for(const {Id,Segments:s} of clip.Curves){
  const k=1+a*3;result[Id]=mix(s[k],s[k+3]??s[k],w);
 }
 return result;
}
// Reuse the authored lids for live playback. Keep the original motion intact
// for inspection and export; only the live clock chooses when to play it.
function idleTiming(clip){
 const {Fps,Duration}=clip.Meta;
 const eyes=clip.Curves.find(c=>c.Id==='ParamEyeLOpen').Segments;
 const at=i=>eyes[1+i*3];
 const n=Math.round(Fps*Duration);
 let first=0,last=0;
 for(let i=0;i<n;i++){
  if(at(i)!==0)continue;
  let start=i;
  while(i<n&&at(i+1)===0)i++;
  if(i-start>last-first){first=start;last=i;}
 }
 if(last-first<Fps*2)throw Error('Missing idle eye hold');
 let a=first,b=last;
 while(a>0&&at(a)<1)a--;
 while(b<n&&at(b)<1)b++;
 const length=(b-a)/Fps;
 function read(t){
  const base=valuesAt(clip,t);
  const frame=t%Duration*Fps;
  if(frame>=a&&frame<=b)base.ParamEyeLOpen=base.ParamEyeROpen=1;
  return base;
 }
 return {read,length,attack:(first-a)/Fps,hold:(last-first)/Fps,
  lid:elapsed=>valuesAt(clip,a/Fps+elapsed).ParamEyeLOpen};
}
function idleScheduler(clips){
 const takes=clips.map(idleTiming),period=clips[0].Meta.Duration;
 // A slot may span a cycle boundary. In that case protect the next take
 // regardless of which one is drawn. Never cover a mouth opening.
 const quiet=p=>!p.ParamMouthOpenY&&!p.ParamMouthForm&&!p.ParamBrowLY&&!p.ParamBrowRY&&
   p.ParamEyeLOpen===1&&p.ParamEyeROpen===1;
 const fps=clips[0].Meta.Fps,frames=Math.round(period*fps);
 const samples=takes.map(take=>Array.from({length:frames},(_,i)=>take.read(i/fps)));
 const slots=takes.map(({length},id)=>{
  const span=Math.round(length*fps);
  return samples[id].map((p,i)=>{
   if(!quiet(p))return false;
   for(let k=1;k<=8;k++){
    if(i>=k?samples[id][i-k].ParamEyeLOpen<.6:samples.some(s=>s[frames+i-k].ParamEyeLOpen<.6))return false;
   }
   for(let j=i;j<=i+span+8;j++){
    const valid=s=>!s.ParamMouthOpenY&&(j<i+span-2||s.ParamEyeLOpen>=.6);
    if(j<frames?!valid(samples[id][j]):!samples.every(s=>valid(s[j-frames])))return false;
   }
   return true;
  });
 });
 let due=0,current=null;
 function reset(t){current=null;due=t+2.8+Math.random()*6.5;}
 function read(id,t,active,earBusy){
  const take=takes[id],base=take.read(t);
  if(active){
   current=null;
   if(due<=t+1)due=t+1.1+Math.random()*1.5;
   return base;
  }
  if(current&&t>=current.end)current=null;
  if(!current&&!earBusy&&t>=due){
   const frame=Math.floor(t%period*fps);
   if(slots[id][frame]&&quiet(base)){
    current={start:t,full:t+take.attack,hold:take.hold,end:t+take.length,take};
    due=t+16+Math.random()*12;
   }else due=t+.08+Math.random()*.22;
  }
  if(current){
   const reopen=current.full+current.hold;
   const resume=eased((t-reopen)/(current.end-reopen));
   const lid=current.take.lid(t-current.start);
   base.ParamEyeLOpen=base.ParamEyeROpen=lid*mix(1,base.ParamEyeLOpen,resume);
   base.ParamMouthForm*=resume;base.ParamBrowLY*=resume;base.ParamBrowRY*=resume;
  }
  return base;
 }
 return {reset,read,get current(){return current;}};
}
// A loose sweep, two diminishing swishes, or a small flick of the curl.
// The core's slow hip movement carries on during the rests between them.
function idleTail(){
 const phrases=[
  [0,0,1.06,1,2.64,-.74,3.88,.19,4.82,0],
  [0,0,.76,.84,1.74,-.73,2.66,.64,3.5,-.29,4.34,0],
  [0,0,.68,-.36,1.34,.74,2.14,-.18,3.04,0]
 ];
 let start,keys,scale,size,index,sign;
 function reset(t){start=t+.55+Math.random()*.6;keys=null;index=-1;}
 function read(t){
  if(keys&&t>start+keys.at(-2)*scale+.26){
   keys=null;start=t+.85+Math.random()*2.4;
  }
  if(t<start)return {bend:0,curl:0};
  if(!keys){
   index=index<0?Math.floor(Math.random()*2):(index+1+Math.floor(Math.random()*2))%3;
   keys=phrases[index];scale=.87+.33*Math.random();
   sign=Math.random()<.5?-1:1;
   size=.108+.038*Math.random();
  }
  const at=lag=>sign*sample(keys,Math.max(0,(t-start-lag)/scale));
  const lead=at(0),tip=at(.22);
  return {bend:size*lead,curl:(index===2?.128:.066)*tip+.104*(tip-lead)};
 }
 return {reset,read};
}
// The butterfly perches on the knot. Idle gestures share neither the tail
// clock nor the reaction trails; the ribbon follows a little behind.
function idleButterfly(){
 const gestures=[
  {name:'flutter',duration:1.88,
   wing:[0,0,.32,.73,.6,.04,.9,.54,1.29,0],
   tilt:[0,0,.42,.58,.94,-.39,1.42,.11,1.88,0],
   light:[0,0,.38,.61,.71,.24,.99,.49,1.69,0]},
  {name:'sway',duration:2.93,
   wing:[0,0,.78,.2,1.74,.05,2.63,0],
   tilt:[0,0,.77,1,1.81,-.63,2.53,.12,2.93,0],
   light:[0,0,.91,.32,2.03,0]},
  {name:'glint',duration:2.14,
   wing:[0,0,.48,.14,1.49,0],
   tilt:[0,0,.68,.32,1.33,-.18,1.93,0],
   light:[0,0,.52,.88,.98,.28,1.27,.59,2.12,0]}
 ];
 let due,beat,last,rate,amount,side;
 function reset(t){due=t+1.25+Math.random()*1.55;beat=null;last=-1;}
 function apply(p,t,active,earBusy){
  if(active){beat=null;due=null;return;}
  if(due===null)due=t+2.4+Math.random()*3.8;
  if(t<due)return;
  if(!beat&&earBusy){due=t+.8;return;}
  if(!beat){
   last=last<0?Math.floor(Math.random()*3):(last+1+Math.floor(Math.random()*2))%3;
   beat=gestures[last];rate=.89+Math.random()*.27;
   side=Math.random()<.5?-1:1;amount=.86+.2*Math.random();
  }
  const u=(t-due)/rate;
  if(u>beat.duration+.32){beat=null;due=t+4.4+Math.random()*5.2;return;}
  const at=(curve,lag=0)=>sample(curve,Math.max(0,u-lag))*amount;
  p.wing=at(beat.wing);
  p.wingSway=.162*side*at(beat.tilt);
  p.glow=at(beat.light);
  p.glint=side*p.glow*Math.cos(u*3.2-.95);
  p.tassel=.59*side*at(beat.tilt,.17)+.65*at(beat.wing,.09)-.48*at(beat.wing,.3);
 }
 return {reset,apply,get gesture(){return beat?.name}};
}
// A small, one-sided reaction to a sound. Leave the ear base under the fringe.
function idleEars(){
 let due,current,last,repeat;
 function reset(t){due=t+4+Math.random()*5;current=null;last=null;repeat=0;}
 function apply(p,t,active,busy){
  if(active){current=null;return;}
  if(!current&&t>=due){
   if(busy){due=t+.65+Math.random()*1.25;return;}
   let side=Math.random()<.5?'L':'R';
   if(side===last&&repeat>=2)side=side==='L'?'R':'L';
   repeat=side===last?repeat+1:1;last=side;
   const gap=.33+Math.random()*.075;
   const curve=[0,0,.11,1,.238,-.16,gap,.55+Math.random()*.13,gap+.15,-.08,gap+.35,0];
   current={side,start:t,rate:.94+Math.random()*.23,size:.2+Math.random()*.053,curve};
   due=t+15.5+Math.random()*12.5;
  }
  if(!current)return;
  const {side,start,rate,size,curve}=current,u=(t-start)/rate;
  if(u>curve.at(-2)+.043){current=null;return;}
  p['flick'+side]=size*sample(curve,u);
  p['tip'+side]=size*sample(curve,Math.max(0,u-.043));
 }
 return {reset,apply,get current(){return current}};
}
// Motion and secondary tracks use the same clock, including the torso accents.
export const rest=()=>({yaw:0,pitch:0,gx:0,gy:0,earL:0,earR:0,flickL:0,tipL:0,flickR:0,tipR:0,tailBend:0,tailCurl:0,wing:0,wingSway:0,glint:0,trail:0,ribbon:0,tassel:0,glow:0,lift:0,wide:0,smile:0,mouth:0,browL:0,browR:0,lean:0,rise:0,open:0,tilt:0});
export function director(canvas,clips,state,{controls=document,signal}={}){
 const idleEyes=idleScheduler(clips.Idle),tail=idleTail(),butterfly=idleButterfly(),ears=idleEars();
 let variant=0,idleVariant=0,cycle=0,skipClosure=false;
 const bags=new Map([['Idle',clips.Idle.length>1?[1]:[]]]);
 function draw(name){
  let bag=bags.get(name);
  if(!bag?.length){
   bag=clips[name].map((_,i)=>i);
   for(let i=bag.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [bag[i],bag[j]]=[bag[j],bag[i]];
   }
   bags.set(name,bag);
  }
  return bag.pop();
 }
 let pointer=null,age=99,active=null,clock=0,next=4.8,last='',follow=true,auto=true;
 let gazeX=0,gazeY=0,headX=0,headY=0,chestX=0,chestY=0,swing=0,speed=0,prior=0;
 let pose=rest(),lastPose=null,blend=1,previousParams={},startParams={};
 const readout=controls?.querySelector('#activity');
 const buttons=controls?.querySelectorAll('[data-act]');
 const report=()=>{
  if(!readout)return;
  const text=active?label[active]:age<2.4&&follow?'看着你':'歇一会儿';
  if(readout.textContent!==text)readout.textContent=text;
  for(const button of buttons){
   const on=String(button.dataset.act===active);
   if(button.getAttribute('aria-pressed')!==on)button.setAttribute('aria-pressed',on);
  }
 };
 const release=()=>{pointer=null;age=99;};
 window.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||state.paused||!follow)return;
  pointer={x:e.clientX,y:e.clientY};age=0;
 },{passive:true,signal});
 document.documentElement.addEventListener('pointerleave',release,{signal});
 window.addEventListener('blur',release,{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)release()},{signal});
 const play=(name,manual=true,take)=>{
  if(!label[name])throw Error('Unknown action '+name);
  variant=take??draw(name);
  if(!clips[name][variant])throw Error('Unknown take '+name+' '+variant);
  lastPose={...pose};startParams={...previousParams};blend=0;active=name;clock=0;last=name;
  if(manual)next=9;
  report();
 };
 function choose(){
  const choices=(age>8?['glance','peek','nap','glance','wink','nap','surprise']:['wink','glance','surprise','wink']).filter(n=>n!==last);
  play(choices[Math.floor(Math.random()*choices.length)],false);
 }
 function reset(t=0,idle=0){
  idleEyes.reset(t);
  tail.reset(t);
  butterfly.reset(t);
  ears.reset(t);
  idleVariant=idle;cycle=Math.floor(t/clips.Idle[0].Meta.Duration);skipClosure=false;
  active=null;clock=0;next=4.8;gazeX=gazeY=headX=headY=chestX=chestY=swing=speed=prior=0;pose=rest();lastPose=null;previousParams={};startParams={};release();report();
 }
 function step(dt,t,still=false){
  const loop=Math.floor(t/clips.Idle[0].Meta.Duration);
  if(!still&&cycle!==loop){cycle=loop;idleVariant=draw('Idle');}
  const base=still?valuesAt(clips.Idle[idleVariant],t):idleEyes.read(idleVariant,t,active,ears.current);
  if(!still){
   age+=dt;
   // Let an idle blink finish before an automatic reaction. If the blink
   // began during another action, don't show just its last few frames.
   const closing=base.ParamEyeLOpen<1&&base.ParamEyeROpen<1&&
     !base.ParamMouthOpenY&&!base.ParamMouthForm&&!base.ParamBrowLY&&!base.ParamBrowRY;
   skipClosure=closing&&(skipClosure||!!active);
   if(skipClosure)base.ParamEyeLOpen=base.ParamEyeROpen=1;
   if(active){
    clock+=dt;
    if(clock>=clips[active][variant].Meta.Duration){active=null;clock=0;next=8+Math.random()*10;}
   }else if(auto&&(next-=dt)<=0&&!closing&&!idleEyes.current&&!ears.current)choose();
  }
  let targetX=0,targetY=0;
  if(pointer&&follow&&age<4){
   const r=canvas.getBoundingClientRect(),unit=.94*Math.min(r.width/1024,r.height/1536);
   const dx=pointer.x-(r.left+r.width/2),dy=(r.top+r.height/2-426*unit)-pointer.y;
   const fade=1-eased((age-2.4)/1.6);
   targetX=Math.tanh(dx/Math.max(92,unit*330))*fade;
   targetY=Math.tanh(dy/Math.max(68,unit*245))*fade;
  }
  gazeX=approach(gazeX,targetX,dt,.066);gazeY=approach(gazeY,targetY,dt,.077);
  headX=approach(headX,gazeX,dt,.156);headY=approach(headY,gazeY,dt,.18);
  chestX=approach(chestX,headX,dt,.21);chestY=approach(chestY,headY,dt,.24);
  const clip=active?clips[active][variant]:null;
  const v=clip?valuesAt(clip,clock):{};
  const tracks=clip?.tracks||{},end=clip?clip.Meta.Duration-clock:0;
  const w=active?eased(clock/.16)*eased(end/.34):0;
  const override=active==='wink'?.32:active==='surprise'?.37:1;
  // Let the eyes find their target first, leaving the head time to settle.
  const wLook=active?override*eased(clock/.18)*eased(end/.36):0;
  const wHead=active?override*eased(clock/.39)*eased(end/.52):0;
  const p=rest();
  p.gx=mix(gazeX,v.ParamEyeBallX||0,wLook);p.gy=mix(gazeY,v.ParamEyeBallY||0,wLook);
  p.yaw=mix(headX,(v.ParamAngleX||0)/18,wHead);p.pitch=mix(headY,(v.ParamAngleY||0)/16,wHead);
  const accent=tracks;
  const bodyWeight=active?eased(clock/.43)*eased(end/.57):0;
  const followWeight=1-bodyWeight*(active==='wink'||active==='surprise'?.62:1);
  p.lean=clamp(.83*chestX*followWeight+sample(accent.lean,clock)+.085*Math.sin(t*1.04));
  p.rise=chestY*8*followWeight+sample(accent.lift,clock);
  p.open=sample(accent.open,clock);
  const wTilt=active?eased(clock/.28)*eased(end/.44):0;
  p.tilt=mix(headX*.054,(v.ParamAngleZ||0)*.00295,wTilt);
  const fold=delay=>sample(tracks.ear,Math.max(0,clock-delay));
  const twitch=(.022*Math.sin(t*2.7)+.035*(headX-chestX))*(active==='glance'?1-.94*w:1);
  const sleepy=active==='nap';
  p.earL=(tracks.earL?sample(tracks.earL,clock):fold(0)*(sleepy?1:.55))+twitch;
  p.earR=(tracks.earR?sample(tracks.earR,clock):fold(sleepy?.145:.075)*(sleepy?.97:.55))-twitch;
  // Crossfade rather than summing two arcs when a reaction takes over.
  const idle=still?{bend:0,curl:0}:tail.read(t);
  const accentWeight=tracks.tail?eased(clock/.35)*eased(end/.54):0;
  p.tailBend=idle.bend*(1-accentWeight);
  p.tailCurl=idle.curl*(1-accentWeight);
  if(tracks.tail){
   const delayed=sample(tracks.tail,Math.max(0,clock-.16));
   p.tailBend+=(delayed-.38)*(sleepy?.372:.42)*accentWeight;
  }
  p.wing=sample(tracks.wing,clock);
  if(tracks.wing){
   const beat=tracks.wing,start=beat[2],finish=beat.at(-2);
   const age=clock-start,duration=finish-start+.68;
   p.lift=clamp(age/duration,0,1);
   p.trail=eased(age/.23)*eased((duration-age)/.59);
   // A pulse follows each fold, then the two silk ends settle separately.
   p.glow=p.trail*(.34+.66*sample(beat,Math.max(0,clock-.061)));
   p.tassel=sample(beat,Math.max(0,clock-.095))-.73*sample(beat,Math.max(0,clock-.32));
  }
  if(!still){
   butterfly.apply(p,t,active,ears.current);
   ears.apply(p,t,active,idleEyes.current||butterfly.gesture||base.ParamEyeLOpen<.8||base.ParamMouthOpenY>.1);
  }
  const facial=id=>mix(base[id]||0,v[id]||0,w);
  p.wide=sample(tracks.wide,clock);p.smile=facial('ParamMouthForm');p.mouth=facial('ParamMouthOpenY');
  p.browL=facial('ParamBrowLY');p.browR=facial('ParamBrowRY');
  const out={...base};
  for(const id of ['ParamEyeLOpen','ParamEyeROpen','ParamBodyAngleZ'])if(id in v)out[id]=mix(base[id],v[id],w);
  if('ParamTailSway' in v)out.ParamTailSway=mix(base.ParamTailSway,v.ParamTailSway,eased(clock/.42)*eased(end/.53));
  out.ParamAngleZ=clamp(mix(base.ParamAngleZ*.77+headX*12,v.ParamAngleZ||0,wTilt),-30,30);
  out.ParamBodyAngleZ=clamp(.64*out.ParamBodyAngleZ+4.4*p.lean,-10,10);
  if(lastPose&&!still){
   blend+=dt/.22;
   const f=eased(blend);
   for(const key in p)if(key!=='ribbon')p[key]=mix(lastPose[key],p[key],f);
   if(!p.trail||clock<.22)p.lift=lastPose.lift;
   for(const key in out)if(key in startParams&&key!=='ParamBreath')out[key]=mix(startParams[key],out[key],f);
   if(blend>=1)lastPose=null;
  }
  // Check both lids after blending. A wink can still smile, including when
  // the other eye is partly narrowed. A two-eye closure always seals the lips.
  p.mouth*=eased((Math.max(out.ParamEyeLOpen,out.ParamEyeROpen)-.27)/.38);
  // Drive the ribbon from visible movement, including interrupted actions.
  const target=.45*p.yaw+.38*p.pitch+out.ParamAngleZ/25;
  if(!still&&dt>0){
   const delta=clamp((target-prior)/dt,-6,6);
   for(let remaining=dt;remaining>0;remaining-=.01){
    const h=Math.min(.01,remaining);speed+=(-140*swing-14*speed-14*delta)*h;swing+=speed*h;
   }
  }
  prior=target;
  p.ribbon=clamp((still?-.56*target:swing)+.075*Math.sin(t*2.4)+.12*p.wing);
  pose=p;previousParams={...out};
  Object.assign(out,{ParamAngleX:p.yaw*18,ParamAngleY:p.pitch*16,ParamEyeBallX:p.gx,ParamEyeBallY:p.gy,
    ParamMouthOpenY:p.mouth,ParamMouthForm:p.smile,ParamBrowLY:p.browL,ParamBrowRY:p.browR});
  report();return out;
 }
 return {durations:Object.fromEntries(Object.entries(clips).filter(([name])=>label[name]).map(([name,c])=>[name,c[0].Meta.Duration])),play,reset,step,get pose(){return pose},get active(){return active},get clock(){return clock},
  get variant(){return active?variant:idleVariant},
  get eyeRest(){return idleEyes.current},
  get butterflyGesture(){return butterfly.gesture},
  get earFlick(){return ears.current},
  set follow(v){follow=v;if(!v)release()},set auto(v){auto=v;if(v)next=5},
  sample(name,time,take=0){reset(time);play(name,true,take);clock=clamp(time,0,clips[name][take].Meta.Duration);lastPose=null;return step(0,time,true);}
 };
}
