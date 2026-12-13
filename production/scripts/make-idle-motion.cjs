const fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'../model/export');
const duration=24, fps=30;
const smooth=x=>x*x*(3-2*x);
function envelope(t,start,attack,hold,release){
 const d=t-start;
 if(d<=0||d>=attack+hold+release)return 0;
 if(d<attack)return smooth(d/attack);
 return d<attack+hold?1:smooth((attack+hold+release-d)/release);
}
// Facial phrases share the breath/sway cycle, with quiet gaps on either side.
// [start, attack, hold, release, aperture, mouth form, brow L/R, eye narrowing]
const patterns=[
 {blinks:[[2.8,.2,2.4,.3],[7.1,.1,.06,.16],[7.55,.1,.06,.16],[10.8,.12,.09,.18],
   [15.83,.17,.37,.29],[18.62,.1,.06,.16],[22.02,.13,.11,.21]],
  faces:[
   [1.08,.48,.63,.46,.94,.66,.38,.48,.05],
   [6.14,.36,.28,.44,0,.14,.79,.26,0],
   [9.6,.6,.42,.49,0,.91,.22,.22,.24],
   [13.72,.56,.64,.65,1,1,.36,.36,.17],
   [19.87,.5,.5,.65,0,.32,-.19,-.19,.25]
  ]},
 {blinks:[[1.86,.13,.09,.19],[5.1,.3,2.7,.4],[9.44,.09,.06,.18],[13.51,.1,.08,.18],
   [14.02,.12,.05,.14],[19.31,.24,.44,.36],[22.18,.13,.09,.18]],
  faces:[
   [2.64,.4,.49,.48,.86,-.6,.19,.8,0],
   [8.83,.4,.42,.5,0,.86,.27,.24,.19],
   [11.85,.39,.48,.55,0,.46,.3,.42,.04],
   [16.83,.7,.72,.83,.98,-.78,-.29,-.22,.32],
   [20.6,.36,.43,.48,0,.62,.65,.25,.1]
  ]}
];
const modelFile=path.join(dir,'FoxSpirit.model3.json'),model=JSON.parse(fs.readFileSync(modelFile));
model.FileReferences.Motions={Idle:[]};
fs.mkdirSync(path.join(dir,'motions'),{recursive:true});
for(const [index,{faces,blinks}] of patterns.entries()){
 const phrase=(t,k,lead=0)=>faces.reduce((sum,f)=>sum+f[k]*envelope(t,f[0]-lead,f[1],f[2]+lead,f[3]),0);
 const eye=t=>(1-phrase(t,8))*(1-Math.max(...blinks.map(k=>envelope(t,...k))));
 const definitions={ParamEyeLOpen:eye,ParamEyeROpen:eye,ParamMouthOpenY:t=>phrase(t,4),ParamMouthForm:t=>phrase(t,5,.08),
  ParamBrowLY:t=>phrase(t,6,.16),ParamBrowRY:t=>phrase(t,7,.16),
  ParamBreath:t=>(1-Math.cos(t*Math.PI/2))/2,ParamAngleZ:t=>12*Math.sin(t*Math.PI/6),
  ParamBodyAngleZ:t=>3*Math.sin(t*Math.PI/3),ParamTailSway:t=>.375*(1-Math.cos(t*Math.PI/3))};
 const curves=Object.entries(definitions).map(([Id,fn])=>{const Segments=[0,fn(0)];for(let i=1;i<=duration*fps;i++)Segments.push(0,i/fps,Number(fn(i/fps).toFixed(6)));return{Target:'Parameter',Id,Segments};});
 const motion={Version:3,Meta:{Duration:duration,Fps:fps,Loop:true,AreBeziersRestricted:true,CurveCount:curves.length,TotalSegmentCount:duration*fps*curves.length,TotalPointCount:(duration*fps+1)*curves.length,UserDataCount:0,TotalUserDataSize:0},Curves:curves};
 const File='motions/idle'+(index?'Alt':'')+'.motion3.json';
 fs.writeFileSync(path.join(dir,File),JSON.stringify(motion));
 model.FileReferences.Motions.Idle.push({File,FadeInTime:.3,FadeOutTime:.3});
}
model.Groups=[{Target:'Parameter',Name:'EyeBlink',Ids:['ParamEyeLOpen','ParamEyeROpen']}];
fs.writeFileSync(modelFile,JSON.stringify(model,null,2)+'\n');
console.log('Generated two 24-second idle takes with quiet eye rests.');
require('./make-reactions.cjs');
