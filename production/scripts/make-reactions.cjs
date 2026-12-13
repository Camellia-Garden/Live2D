// Native Cubism motion curves, plus the preview's secondary articulation tracks.
// One source of timing for the MOC3 and the supporting renderer.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../model/export'), fps=30;
const file=path.join(root,'FoxSpirit.model3.json');
const setting=JSON.parse(fs.readFileSync(file));
// All times are seconds. Keep eye closures quick and reserve time for the
// reaction itself. Secondary tracks share each clip's clock, including holds.
const clips={
 nap:[11.2,{
   mouth:[0,0,.21,0,.72,.91,.94,.83,1.32,0],
   smile:[0,0,.17,0,.78,-.68,1.33,0],
   eyes:[0,1,.63,.77,.96,.91,1.67,0,9.05,0,9.5,.61,9.8,.14,10.41,1],
   pitch:[0,0,.85,-.22,1.23,-.08,2.09,-.88,2.8,-.74,4.1,-.92,6.25,-.76,8.28,-.91,9.04,-.8,9.51,.14,10.26,-.13,11.17,0],
   roll:[0,0,1.2,5,2.6,20,5.56,17,8.02,20,9.02,17,9.72,-4,11.1,0],
   body:[0,0,2.28,3,5.18,2.2,7.9,2.8,9,2.2,9.86,-.8,11.2,0],
   ear:[0,0,.77,.08,1.28,.04,2.22,1,5.1,.93,8.98,1,9.75,-.16,10.24,.08,11.1,0],
   brow:[0,0,1.8,-.35,9.05,-.35,9.52,.42,10.68,0],
   wing:[0,0,1.92,0,2.085,1,2.27,0,2.465,.85,2.68,0],
   tail:[0,.38,1.2,.06,2.95,.81,5.12,.21,7.22,.7,8.85,.3,9.62,.8,10.54,.13,11.2,.38],
   lean:[0,0,1.2,.16,2.7,.7,5.6,.55,8.3,.67,9.02,.59,9.86,-.12,11.2,0],
   lift:[0,0,.94,-6,1.29,-3,2.43,-27,3.04,-21,4.22,-29,6.31,-21,8.48,-28,9.03,-24,9.65,10,10.32,-5,11.2,0],
   open:[0,0,2.6,-15,9,-13,9.9,9,11.2,0]
 }],
 glance:[7.2,{
   wing:[0,0,2.56,0,2.78,.76,3.02,0,3.24,.57,3.53,0],
   mouth:[0,0,4.54,0,4.96,.82,5.33,.76,5.83,0],
   smile:[0,0,4.24,0,4.96,-.55,5.33,-.49,5.94,0],
   gx:[0,0,.34,-.9,1.98,-.78,2.4,.87,4.38,.8,4.82,.46,5.94,.48,6.64,0],
   gy:[0,0,.32,.22,2,.16,2.46,.35,4.26,.27,4.88,-.43,5.91,-.37,6.68,0],
   yaw:[0,0,.93,-.8,2.12,-.72,3.26,.86,4.48,.76,5.32,.46,5.91,.42,7.17,0],
   pitch:[0,0,.94,.2,3.3,.32,4.31,.26,5.41,-.35,6.1,-.29,7.2,0],
   eyes:[0,1,2.03,1,2.13,0,2.29,1,5.93,1,6.03,0,6.19,1],
   roll:[0,0,1.08,-9,2.1,-8,3.43,12,4.42,11,5.7,6,7.2,0],
   earL:[0,0,.22,0,1.82,.68,5.6,.68,7.16,0],
   earR:[0,0,.34,0,1.98,.65,5.73,.65,7.2,0],
   tail:[0,.38,1.26,.04,2.96,.92,4.48,.07,5.88,.79,6.76,.29,7.2,.38],
   lean:[0,0,1.3,-.62,2.2,-.58,3.6,.67,4.6,.54,5.76,.28,7.2,0],
   lift:[0,0,1.42,4,3.52,6,5.56,-6,7.2,0]
 }],
 surprise:[4.4,{
   wing:[0,0,.24,0,.406,1,.58,0,.75,.84,.99,0],
   eyes:[0,1,.12,.55,.25,1,2.68,1,2.8,0,2.99,1,3.3,1,3.39,0,3.55,1],
   wide:[0,0,.29,1,1.45,.92,2.46,.79,2.92,0],
   brow:[0,0,.27,1,1.41,.91,2.55,.76,3.28,0],
   mouth:[0,0,.36,1,1.24,.94,2.27,.78,2.65,0],
   pitch:[0,0,.11,-.1,.4,.56,.96,.34,2.3,.39,3.12,-.12,4.18,0],
   ear:[0,0,.13,.11,.4,-.55,.87,-.33,2.46,-.26,3.55,0],
   tail:[0,.38,.6,.96,1.57,.025,2.61,.8,3.61,.16,4.4,.38],
   roll:[0,0,.36,-6,1.12,4,2.62,3,4.19,0],
   lift:[0,0,.13,-7,.43,24,.92,12,2.38,8,3.02,-4,3.66,2,4.4,0],
   open:[0,0,.2,-4,.5,31,1.14,17,2.36,13,3.32,-3,4.4,0]
 }],
 wink:[3.4,{
   wing:[0,0,.49,0,.71,.93,.96,0,1.18,.68,1.45,0],
   mouth:[0,0,.42,0,.84,.97,1.35,.87,1.94,0],
   left:[0,1,.2,1,.36,0,1.96,0,2.22,1],right:[0,1,.43,.88,1.62,.95,2.4,1],
   roll:[0,0,.62,-24,1.91,-20,2.96,3,3.4,0],
   smile:[0,0,.48,1,1.87,.94,2.45,.64,3.14,0],
   brow:[0,0,.44,.39,1.94,.27,2.8,0],body:[0,0,.76,-3,1.96,-2.7,3.33,0],
   earL:[0,0,.11,.04,.62,.99,1.96,.94,2.78,-.065,3.12,.04,3.4,0],
   earR:[0,0,.48,-.09,1.88,-.035,2.61,.055,3.25,0],
   tail:[0,.38,.67,.025,1.6,.91,2.57,.055,3.4,.38],
   lean:[0,0,.78,-.88,1.89,-.75,2.91,.1,3.4,0],
   lift:[0,0,.62,9,1.99,4,2.85,-3,3.4,0],open:[0,0,.78,12,1.85,9,2.93,0]
 }],
 peek:[7.6,{
   wing:[0,0,1.69,0,1.93,.86,2.21,0,2.48,.63,2.77,0],
   mouth:[0,0,3.47,0,3.89,.76,4.16,.7,4.79,0],
   smile:[0,0,3.22,0,3.93,.47,4.58,.33,5.07,0],
   left:[0,1,.46,0,5.83,0,6.14,1],
   right:[0,1,.45,0,1.1,0,1.61,.76,3.26,.9,5.24,.82,5.55,0,5.91,0,6.2,1],
   gx:[0,0,1.16,.12,1.56,.88,3.09,.8,3.66,-.56,5.21,-.53,5.79,0],
   gy:[0,0,1.04,0,1.65,.43,4.92,.23,5.58,0],
   yaw:[0,0,1,0,2.08,.54,3.33,.48,4.37,-.25,5.31,-.22,6.95,0],
   pitch:[0,0,.8,-.49,1.2,-.48,2.16,-.06,5.16,-.09,5.74,-.35,6.95,0],
   roll:[0,0,.89,12,2.24,21,3.46,19,5.28,14,7.18,0],
   earL:[0,0,.94,.89,1.77,.79,3.59,.68,5.57,.91,6.88,-.04,7.52,0],
   earR:[0,0,1,.85,1.22,.8,1.79,-.13,3.6,.04,5.58,.73,6.63,-.08,7.38,0],
   tail:[0,.38,1.06,.83,2.48,.055,3.94,.89,5.48,.1,6.68,.68,7.6,.38],
   brow:[0,0,1.12,0,1.71,.68,5.1,.48,5.74,0],
   lean:[0,0,.96,.21,2.44,.82,3.59,.73,4.74,-.2,5.56,-.13,6.94,.08,7.6,0],
   lift:[0,0,.97,-14,2.25,5,5.22,2,5.86,-8,6.81,3,7.6,0],
   open:[0,0,1.14,-8,2.51,7,5.78,-4,7.6,0]
 }]
};
function sample(track,t){
 for(let i=2;i<track.length;i+=2)if(t<track[i]){
  let a=(t-track[i-2])/(track[i]-track[i-2]);a=a*a*(3-2*a);
  return track[i-1]+(track[i+1]-track[i-1])*a;
 }
 return track.at(-1);
}
// Reverse the performance, never the artwork. Keep the tail rooted on the
// same hip and the light on the butterfly. Give each take its own timing.
function otherSide(name,src){
 const alt={...src,earL:src.earR,earR:src.earL};
 if(src.left){alt.left=src.right;alt.right=src.left;}
 for(const id of ['gx','yaw','roll','body','lean']){
  if(src[id])alt[id]=src[id].map((v,i)=>i%2?-v:v);
 }
 if(name==='glance'){
  alt.gy=[0,0,.42,-.22,2,-.14,2.46,.31,4.26,.22,4.88,-.32,5.91,-.28,6.68,0];
  alt.pitch=[0,0,.94,-.17,3.3,.29,4.31,.19,5.41,-.27,6.1,-.23,7.2,0];
  alt.mouth=[0,0,.75,0,1.17,.81,1.62,.68,2.09,0];
  alt.smile=[0,0,.53,0,1.2,-.45,2.23,0];
 }else if(name==='wink'){
  alt.mouth=[0,0,.25,0,.66,.9,1.5,.94,2.13,0];
 }else if(name==='peek'){
  alt.mouth=[0,0,1.73,0,2.2,.81,2.69,.74,3.23,0];
  alt.smile=[0,0,1.4,0,2.32,-.48,3.38,0];
 }
 // Offset the first hold, tapering to zero at both clip boundaries.
 const [pivot,offset,end]={glance:[2.1,.34,4.7],wink:[1.9,.14,3.4],peek:[3.2,-.34,5.6]}[name];
 for(const [id,keys] of Object.entries(alt)){
  alt[id]=keys.map((v,i)=>i%2?v:+(v+offset*Math.max(0,Math.min(v/pivot,(end-v)/(end-pivot)))).toFixed(5));
 }
 return alt;
}
const secondary={};
for(const [name,[duration,src]] of Object.entries(clips)){
 const entries=setting.FileReferences.Motions[name]=[];
 const takes=['glance','wink','peek'].includes(name)?[src,otherSide(name,src)]:[src];
 for(const [side,tracks] of takes.entries()){
 const key=name+(side?'Alt':'');
 const n=Math.round(duration*fps);
 if(Math.abs(n-duration*fps)>1e-6)throw Error(name+' duration is not frame-aligned');
 for(const [key,track] of Object.entries(tracks)){
  if(track.length%2||track[0]!==0||track.at(-2)>duration||track.some((v,i)=>!Number.isFinite(v)||(i>=2&&i%2===0&&v<=track[i-2])))throw Error(name+' invalid '+key);
 }
 const get=(key,t,fallback=0)=>tracks[key]?sample(tracks[key],t):fallback;
 const mapping={ParamEyeLOpen:t=>get('left',t,get('eyes',t,1)),ParamEyeROpen:t=>get('right',t,get('eyes',t,1)),
 ParamAngleZ:t=>get('roll',t),ParamAngleX:t=>get('yaw',t)*18,ParamAngleY:t=>get('pitch',t)*16,
 ParamEyeBallX:t=>get('gx',t),ParamEyeBallY:t=>get('gy',t),ParamMouthOpenY:t=>get('mouth',t),ParamMouthForm:t=>get('smile',t),
 ParamBrowLY:t=>get('brow',t)*(side?1:name==='peek'?0:name==='wink'?-.65:1),
 ParamBrowRY:t=>get('brow',t)*(!side?1:name==='peek'?0:name==='wink'?-.65:1)};
 if(tracks.body)mapping.ParamBodyAngleZ=t=>get('body',t);
 if(tracks.tail)mapping.ParamTailSway=t=>get('tail',t);
 const Curves=Object.entries(mapping).map(([Id,fn])=>{
  const Segments=[0,fn(0)];
  for(let i=1;i<=n;i++)Segments.push(0,i/fps,+fn(i/fps).toFixed(5));
  return {Target:'Parameter',Id,Segments};
 });
 const motion={Version:3,Meta:{Duration:duration,Fps:fps,Loop:false,AreBeziersRestricted:true,CurveCount:Curves.length,TotalSegmentCount:n*Curves.length,TotalPointCount:(n+1)*Curves.length,UserDataCount:0,UserDataSize:0,TotalUserDataSize:0},Curves};
 const File='motions/'+key+'.motion3.json';
 fs.writeFileSync(path.join(root,File),JSON.stringify(motion));
 entries.push({File,FadeInTime:.1,FadeOutTime:.27});
 secondary[key]=Object.fromEntries(['ear','earL','earR','wing','wide','tail','lean','lift','open'].filter(k=>tracks[k]).map(k=>[k,tracks[k]]));
 }
}
fs.writeFileSync(path.join(root,'motions/secondary.json'),JSON.stringify(secondary,null,2));
fs.writeFileSync(file,JSON.stringify(setting,null,2)+'\n');
