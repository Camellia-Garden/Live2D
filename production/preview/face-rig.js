// Authored for FoxSpirit v06. Keep Cubism's deformed XY, UV, opacity and order.
// Split head triangles once for curved projection, preserving barycentric weights.
export function surface(d,i,gl){
 const head=/^(Eye|Brow|Mouth|Underpaint|Ribbon|Flower|DingXianYou|Common_|Head_)/.test(d.ids[i]);
 const shoulder=/^(Day_|Night_|Hand_|LegFoot_|Tail_)/.test(d.ids[i]);
 const indices=d.indices[i],src=d.vertexPositions[i],uv=d.vertexUvs[i];
 const n=d.ids[i].startsWith('Tail_')?10:shoulder?5:!head?1:/Head_Hair|Hair_Front|EyeClosed|^Eye_|Common_Ear|Ribbon|DingXianYou/.test(d.ids[i])?10:5;
 const pairs=[],weights=[],elements=[],cache=new Map();
 for(let j=0;j<indices.length;j+=3){
  const a=indices[j],b=indices[j+1],c=indices[j+2];
  function vertex(s,t){
   const u=n-s-t,key=[[a,u],[b,s],[c,t]].filter(x=>x[1]).sort((x,y)=>x[0]-y[0]).join();
   if(cache.has(key))return cache.get(key);
   const k=pairs.length/4;cache.set(key,k);
   const get=(v,o)=>(u*v[2*a+o]+s*v[2*b+o]+t*v[2*c+o])/n;
   pairs.push(get(uv,0),get(uv,1),512+1024*get(src,0),768-1024*get(src,1));
   weights.push(2*a,2*b,2*c,u/n,s/n,t/n);
   return k;
  }
  for(let s=0;s<n;s++)for(let t=0;t<n-s;t++){
   elements.push(vertex(s,t),vertex(s+1,t),vertex(s,t+1));
   if(s+t+1<n)elements.push(vertex(s+1,t),vertex(s+1,t+1),vertex(s,t+1));
  }
 }
 const attr=gl.createBuffer(),pos=gl.createBuffer(),index=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,attr);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pairs),gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(elements),gl.STATIC_DRAW);
 const xy=new Float32Array(pairs.length/2),w=new Float32Array(weights);
 const kind=({Eye_L:2,Eye_R:3,Mouth:4,Underpaint_Mouth:4,EyeClosed_L:5,EyeClosed_R:6,Head_Hair_Base_NeedsHiddenSeams:7,Common_Hair_Front:8,Common_Ear_R:9,Common_Ear_L:9})[d.ids[i]]??(head?1:d.ids[i].startsWith('Tail_')?-2:shoulder?-1:0);
 return {kind,count:elements.length,bind(loc){
  const v=d.vertexPositions[i];
  for(let j=0,k=0;j<w.length;j+=6,k+=2){
   const a=w[j],b=w[j+1],c=w[j+2],u=w[j+3],s=w[j+4],t=w[j+5];
   xy[k]=v[a]*u+v[b]*s+v[c]*t;xy[k+1]=v[a+1]*u+v[b+1]*s+v[c+1]*t;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,pos);gl.bufferData(gl.ARRAY_BUFFER,xy,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(loc.position);gl.vertexAttribPointer(loc.position,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,attr);gl.enableVertexAttribArray(loc.data);gl.vertexAttribPointer(loc.data,4,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
 }};
}
export const vertexSource=`
precision highp float;
attribute vec2 position;
attribute vec4 data;
attribute vec4 spark;
uniform float tassel;
varying vec2 light;
uniform vec2 scale,turn,ears,brows,lids;
uniform vec4 earFlick;
uniform vec4 posture;
uniform float breath,tailBend,tailCurl;
uniform vec4 expression;
uniform float kind,ribbon,wing,wingSway;
varying vec2 texcoord,source;
float fade(float x,float a,float b){return 1.-smoothstep(a,b,abs(x));}
void main(){
 texcoord=vec2(data.x,1.-data.y);source=data.zw;
 vec2 pt=position;
 if(kind!=0.){
  float x=source.x-512.,y=source.y,side=sign(x);
  vec2 pin=vec2(x,y);
  if(kind==9.){
   // Root line slopes down into the hair. Rotate the tip out and down,
   // shortening the ear's apparent height as the pinna turns away.
   float e=x<0.?ears.x:ears.y;
   vec2 q=vec2(abs(x)-55.,y-108.);
   float tip=(.5*q.x-q.y)/145.5;
   float base=(q.x-115.*tip)/140.;
   float drop=clamp(e,0.,1.),bend=drop*(1.-drop);
   // Keep the cut line under the fringe, also during the wake-up flick.
   float root=1.-smoothstep(.0,.52,tip);
   float perk=clamp(-e*3.,0.,1.);
   x+=side*((96.*tip-36.*base-4.)*drop+tip*86.*bend-18.*tip*perk-4.*root);
   y+=(140.*tip+72.*base+1.+42.*tip*tip)*drop-tip*118.*bend-4.*tip*perk+8.*root;
   // A brief flick travels outwards. Pin the root and let the fur at the
   // very tip turn a few frames later, independently of the full ear fold.
   vec2 angles=side<0.?earFlick.xy:earFlick.zw;
   float flickAngle=mix(angles.x,angles.y,smoothstep(.43,.93,tip))*smoothstep(.03,.54,tip);
   vec2 radius=vec2(abs(x)-121.,y-139.);
   vec2 delta=mat2(cos(flickAngle),sin(flickAngle),-sin(flickAngle),cos(flickAngle))*radius-radius;
   x+=side*delta.x;
   y+=delta.y;
  }
  // Rotate the entire facial plane about a shared pivot. Only the outer
  // locks and the back of the skull recede. Never pin the jaw to the collar.
  float front=fade(x,108.,240.)*smoothstep(57.,190.,y);
  float depth=mix(19.,158.,front);
  float yaw=turn.x*.189, pitch=turn.y*.137;
  float cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
  vec2 shift=vec2((cy-1.)*x+sy*depth,(cp-1.)*(y-340.)-sp*(cy*depth-sy*x));
  // Carry the collar with the jaw. Additional roll is about the neck.
  vec2 neck=vec2(x,y-439.)+shift;
  float ct=cos(posture.w),st=sin(posture.w);
  shift+=(mat2(ct,st,-st,ct)*neck-neck);
  shift*=1.-smoothstep(438.,670.,y);
  if(kind<0.||kind==7.){
   // Project the collar on the torso, not on the rounded face. Carry the
   // neck contact under the jaw, then spread its pull along the lapels.
   float collar=1.-smoothstep(442.,812.,y);
   vec2 turnCloth=vec2(12.*turn.x,-6.*turn.y);
   float roll=.22*posture.w;
   turnCloth+=vec2(-roll*(y-502.),roll*x);
   float contact=(1.-smoothstep(428.,495.,y))*fade(x,34.,126.);
   vec2 garment=mix(turnCloth*collar,shift,contact);
   // The base hair mesh contains two small painted shoulder patches.
   // Seat them on the same surface as both collars under the locks.
   float seam=smoothstep(399.,474.,y)*fade(x,128.,203.);
   if(kind==7.){
    shift=mix(shift,garment,seam);
    shift.y+=seam*smoothstep(449.,494.,y)*4.;
   }else shift=garment;
  }
  shift+=vec2(x,y)-pin;
  // Weight transfers at the waist. Feet stay planted, shoulder and wrist
  // amplitudes taper separately, shared by the hand and both costumes.
  float drape=clamp((y-467.)/930.,0.,1.);
  float torso=1.-mix(drape,smoothstep(0.,1.,drape),.34);
  float cuff=smoothstep(470.,935.,y)*(1.-smoothstep(932.,1290.,y))*smoothstep(120.,306.,abs(x));
  float chest=smoothstep(440.,565.,y)*(1.-smoothstep(596.,916.,y));
  float sway=posture.x;
  shift.x+=sway*(19.*torso+2.*cuff+.028*max(0.,440.-y));
  shift.y+=sway*.028*x*torso;
  shift.y-=(posture.y+breath*13.)*torso;
  shift.y-=chest*breath*3.;
  shift.x+=side*breath*chest*smoothstep(25.,215.,abs(x))*3.;
  shift.x+=side*cuff*(posture.z*.58+breath*6.);
  shift.y-=cuff*(posture.z*.33+breath*2.5);
  if(kind==-2.){
   // The tail is anchored at the hip and must not inherit sleeve expansion.
   float reach=1.-smoothstep(535.,1000.,y);
   vec2 r=vec2(x-211.,y-954.);
   float a=-tailBend*(.72+.28*reach)*(tailBend>0.?.81:1.);
   vec2 freeTail=vec2(sway*5.,-(posture.y+breath*13.)*.22);
   // Rotate the distal fur about its own centreline before the main sweep.
   // The weight reaches zero above the cuff and the hidden root.
   vec2 endPoint=vec2(x-307.,y-714.);
   float curl=-tailCurl*(1.-smoothstep(533.,714.,y));
   vec2 lag=mat2(cos(curl),sin(curl),-sin(curl),cos(curl))*endPoint-endPoint;
   freeTail+=mat2(cos(a),sin(a),-sin(a),cos(a))*(r+lag)-r;
   // v06 cuts around the right sleeve and fingers. Keep an underlap at
   // the inside edge, fading out toward the outer fur and the curled tip.
   // Retain a wide arc across the outer silhouette. Only the cut edge
   // near the elbow and fingers needs to stay under the outfit.
   float cut=clamp(190.+.69*(y-584.),185.,370.);
   float inner=1.-smoothstep(cut+3.,cut+167.-79.*smoothstep(710.,910.,y),x);
   float joint=smoothstep(471.,586.,y)*inner;
   // Moving inward already hides the cut under the sleeve. Release that
   // constraint above the elbow so the curl can rotate without flattening.
   joint*=1.-smoothstep(0.,.09,tailBend)*(1.-smoothstep(600.,810.,y));
   joint=max(joint,smoothstep(917.,977.,y)*fade(x,371.,448.));
   float hem=smoothstep(981.,1063.,y);
   vec2 overlap=vec2(13.-8.*hem,6.*smoothstep(874.,975.,y)-15.*hem);
   shift=mix(freeTail,shift-overlap,joint);
  }
  if(kind>0.){
  float eyeY=x<0.?322.:320.;
  float ex=x<0.?456.:573.;
  float faceX=fade(source.x-ex,22.,50.);
  shift.y-=faceX*fade(y-248.,6.,29.)*(x<0.?brows.x:brows.y)*4.5;
  if(kind==2.||kind==3.){
   float opening=kind==2.?lids.x:lids.y;
   shift.y+=opening*expression.x*.075*(y-eyeY);
   // Lower the eyelid towards the painted closed lash instead of lifting the whole eye.
   float inner=(source.x-ex)*(kind==2.?1.:-1.);
   float arc=clamp(1.-.11*inner-.0045*inner*inner,-4.,2.);
   shift.y+=(1.-opening)*((kind==2.?6.6:6.9)+arc);
   // Preserve lash thickness as the opening contracts around the pupil.
   float lashY=y-eyeY+22.-.012*(inner+3.)*(inner+3.);
   shift.y-=4.1*(1.-opening)*fade(lashY+8.,3.,11.);
  }
  if(kind==5.||kind==6.)shift.y+=max(0.,expression.y)*(-3.+.006*(source.x-ex)*(source.x-ex));
  // The ornament and surrounding hair share the same field at the cut lines.
  vec2 b=source-vec2(674.,225.);
  float weight=fade(b.x,45.,94.)*fade(b.y,37.,83.);
  float flutter=weight*wing;
  float axis=b.x-.09*b.y;
  vec2 fold=-vec2(axis*.41,1.4+.23*abs(axis))*flutter;
  // Keep the bottom of the wings attached to the ribbon. Neighbouring
  // shared edges taper to zero, clear of the eye and the ear tip.
  vec2 pinWing=b-vec2(0.,23.);
  float theta=wingSway*weight;
  shift+=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*(pinWing+fold)-pinWing;
  float cord=fade(abs(x)-181.,25.,69.)*smoothstep(257.,372.,y)*(1.-smoothstep(392.,454.,y));
  float flick=x>0.?tassel*10.:-tassel*2.5;
  float arc=ribbon*(x>0.?14.:12.)+flick;
  shift.x+=cord*arc;
  shift.y-=cord*arc*arc/229.;
  }
  pt+=shift*vec2(1.,-1.)/1024.;
 }
 light=vec2(0.);
 gl_PointSize=1.;
 if(kind==10.){
  float c=cos(wingSway),s=sin(wingSway);
  pt+=(mat2(c,s,-s,c)*spark.xy)*vec2(1.,-1.)/1024.;
  gl_PointSize=abs(spark.z);
  light=vec2(spark.w,sign(spark.z));
 }
 // Reserve headroom for lifted shoulders without zooming the model out.
 gl_Position=vec4((pt-vec2(0.,22./1024.))*scale,0.,1.);
}`;

export const fragmentSource=`
precision highp float;
uniform sampler2D tex;
uniform float kind,opacity;
uniform float glow;
varying vec2 light;
uniform vec2 gaze,lids;
uniform vec4 expression,multiplyColor,screenColor;
varying vec2 texcoord,source;
void main(){
 if(kind==10.){
  vec2 p=abs(gl_PointCoord-.5);
  float r=dot(p,p),falloff=exp(-18.*r);
  float star=exp(-13.*(p.x+p.y))*2.+exp(-80.*min(p.x,p.y)-7.*max(p.x,p.y));
  float a=clamp(light.x*(light.y<0.?star+.27*falloff:falloff),0.,1.);
  vec3 mint=mix(vec3(.28,.88,.58),vec3(1.,1.,.78),light.y<0.?falloff:.42);
  gl_FragColor=vec4(mint*a,a);return;
 }
 vec4 c=texture2D(tex,texcoord);
 if(glow>0.&&kind>0.){
  vec2 b=source-vec2(674.,225.);
  float leaf=smoothstep(.018,.16,c.g-c.b)*(1.-smoothstep(.012,.13,c.r-c.g));
  float illumination=(1.-smoothstep(.72,1.12,length(b/vec2(52.,47.))))*glow;
  c.rgb=mix(c.rgb,vec3(.69,1.,.54),illumination*leaf*.63);
 }
 // Extend cut edges by one atlas texel only on hidden joins.
 if(kind>=7. && c.a<.995 && source.y>113. && source.y<390. && abs(source.x-512.)<195.){
  vec4 original=c;
  vec2 stepUV=vec2(1.18/2048.,0.);
  vec4 n=texture2D(tex,texcoord+stepUV);if(n.a>c.a)c=n;
  n=texture2D(tex,texcoord-stepUV);if(n.a>c.a)c=n;
  n=texture2D(tex,texcoord+stepUV.yx);if(n.a>c.a)c=n;
  n=texture2D(tex,texcoord-stepUV.yx);if(n.a>c.a)c=n;
  float strength=(kind==7.?1.:kind==8.?.68:.4)*smoothstep(113.,125.,source.y);
  c.rgb=mix(c.rgb,original.rgb,original.a);
  c.a=mix(original.a,c.a,strength);
 }
 if(kind==2.||kind==3.){
  // Shift iris and highlights together, pinning the lashes and the tear ducts.
  float dir=kind==2.?1.:-1.;
  vec2 center=kind==2.?vec2(456.,322.):vec2(573.,320.);
  vec2 q=source-center;
  float u=q.x*dir;
  vec2 delta=vec2(gaze.x*6.6,-gaze.y*4.0);
  float upper=-23.+.012*(u+3.)*(u+3.);
  float lower=23.4-.008*(u+3.)*(u+3.);
  float cover=smoothstep(upper-1.,upper+2.5,q.y)*(1.-smoothstep(lower-1.,lower+1.8,q.y));
  cover*=smoothstep(-33.,-26.,u)*(1.-smoothstep(19.,22.,u));
  // Read the iris in physical eye space as the native eye mesh closes.
  // The v06 meshes have different closed/open height ratios on the two sides.
  float opening=kind==2.?lids.x:lids.y;
  float aperture=mix(kind==2.?.084:.07,1.,opening);
  float arc=clamp(1.-.11*u-.0045*u*u,-4.,2.);
  vec2 r=vec2(q.x,q.y*aperture+(2.2+arc)*(1.-opening))-delta;
  vec2 iris=r*vec2(1.+.065*expression.x,1.+.055*expression.x);
  float edge=length(iris/vec2(19.9,22.55));
  float oldEdge=length(q/vec2(21.7,23.85));
  float inside=1.-smoothstep(.97,1.03,edge);
  // Use the existing white when uncovered by a moving pupil.
  vec3 sclera=mix(vec3(.85,.71,.67),vec3(1.,.969,.94),smoothstep(-22.,-5.,q.y));
  vec3 clean=mix(c.rgb,sclera,1.-smoothstep(1.01,1.11,oldEdge));
  vec2 fetch=iris;
  fetch.y=max(fetch.y,-22.+.011*(fetch.x*dir+3.)*(fetch.x*dir+3.));
  fetch.y=min(fetch.y,21.5-.01*fetch.x*fetch.x);
  vec3 color=texture2D(tex,texcoord+(fetch-q)*(.9689/2048.)).rgb;
  color=mix(color,vec3(.44,.235,.118),smoothstep(.90,.99,edge)*.62);
  float amount=smoothstep(0.,3.4,length(delta)+expression.x*3.+(1.-opening)*18.);
  c.rgb=mix(c.rgb,mix(clean,color,inside),cover*amount);
  float shade=(1.-smoothstep(0.,10.,(q.y-upper)*aperture))*cover;
  c.rgb*=1.-vec3(.14,.22,.23)*shade*max(1.-opening,-gaze.y*.6);
  c.a*=smoothstep(.075,.195,opening);
 }
 if(kind==5.||kind==6.){
  float opening=kind==5.?lids.x:lids.y;
  float painted=1.-smoothstep(.105,.2,opening);
  c.a*=painted/max(.001,opacity);
 }
 if(kind==4.){
  vec2 q=source-vec2(516.,382.);
  float smile=max(0.,expression.y),open=clamp(expression.z,0.,1.);
  if(smile>.001||open>.001){
   vec2 lookup=q;
   lookup.y+=smile*(.007*q.x*q.x-.7);
   lookup.x*=1.-smile*.04;
   vec4 sm=texture2D(tex,texcoord+(lookup-q)*(.9689/2048.));
   c.rgb=mix(c.rgb,sm.rgb,sm.a);
   float mask=(1.-smoothstep(23.5,26.,abs(q.x)))*(1.-smoothstep(4.,7.8,abs(q.y)));
   vec3 skin=texture2D(tex,texcoord+vec2(0.,(-7.-q.y)*.9689/2048.)).rgb;
   // Keep the opening inside the painted mouth patch, with no jaw scaling.
   float roundness=max(1.-expression.w,max(0.,-expression.y));
   float width=mix(17.8+4.8*smile,11.7,roundness);
   float halfH=.55+open*(9.65+1.65*roundness);
   float u=(q.x+1.)/(.1+width*sqrt(open));
   float v=(q.y-.9)/halfH;
   float arc=(.24+.52*smile)*(1.-roundness);
   float dist=length(vec2(u,v+arc*u*u));
   c.rgb=mix(c.rgb,skin,mask*smoothstep(.0,.32,open));
   vec3 lip=mix(vec3(.42,.15,.16),vec3(.75,.31,.30),smoothstep(-.87,.56,v));
   float tongue=smoothstep(-.08,.14,v-.27*u*u);
   lip=mix(lip,vec3(.99,.58,.54),tongue*.96);
   lip=mix(lip,vec3(.54,.23,.18),smoothstep(.78,.99,dist));
   float aa=clamp(1.1/halfH,.09,.45);
   c.rgb=mix(c.rgb,lip,(1.-smoothstep(1.-aa,1.+aa,dist))*smoothstep(.0,.19,open));
  }
 }
 c.rgb*=multiplyColor.rgb;c.rgb+=screenColor.rgb*(1.-c.rgb);c.a*=opacity;
 gl_FragColor=vec4(c.rgb*c.a,c.a);
}`;

// Anchor all the light points on the butterfly's live mesh. They go through
// the same head projection as the wings, including roll, breath and posture.
export function makeTrail(gl,d,loc,uni){
 const i=d.ids.indexOf('DingXianYou'),v=d.vertexPositions[i],base=v.slice();
 const buf=gl.createBuffer(),points=new Float32Array(4*192);
 const x0=base[0],y0=base[1],dx=base[2]-x0,dy=base[3]-y0,den=dx*dx+dy*dy;
 const x=(674.-512.)/1024.-x0,y=(768.-225.)/1024.-y0;
 return (pose,unit)=>{
  if(pose.trail<.001&&pose.glow<.001)return;
  const u=v[2]-v[0],w=v[3]-v[1],a=(u*dx+w*dy)/den,b=(w*dx-u*dy)/den;
  let k=0;
  const point=(x,y,size,strength)=>{
   points[k++]=x;points[k++]=y;
   points[k++]=Math.sign(size)*Math.max(2,Math.abs(size)*unit);
   points[k++]=strength;
  };
  const t=pose.lift,brightness=pose.trail;
  point(2,-5,162,pose.glow*.26);
  for(const side of [-1,1]){
   const ex=side*(39-16*pose.wing),ey=-33-10*pose.wing;
   const shimmer=pose.glow+.46*side*pose.glint;
   point(ex,ey,39,shimmer*.51);
   point(ex,ey,-21,shimmer*.93);
   const glint=Math.max(0,side*pose.glint);
   if(glint>.01){
    point(ex+side*9,ey-8,-33,glint*.94);
    point(ex+side*14,ey-19,13,glint*.75);
   }
  }
  // Short swept light, then a handful of motes. All positions are a pure
  // function of clip time so pause, seek and costume changes are continuous.
  for(let arc=0;brightness>.001&&arc<2;arc++){
   const progress=(t-arc*.224)/.76;
   const path=s=>[32+127*s+arc*3,-24-s*71-24*Math.sin(s*5.3)+arc*17];
   for(let j=0;j<50;j++){
    const age=j/49,s=progress-.43*age;
    if(s<0||s>1)continue;
    const [x,y]=path(s),alpha=brightness*(1-age)*(1-s*s)*(arc?.72:1);
    point(x,y,10-4*age,.46*alpha);
    if(!j){point(x,y,32,.48*alpha);point(x,y,-25,alpha);}
   }
   for(let j=0;j<6;j++){
    const s=.09+.137*j,age=(progress-s)/.54;
    if(age<0||age>1)continue;
    const [x,y]=path(s),z=Math.sin(age*Math.PI)*brightness;
    const offset=(j%2?1:-1)*(7+age*16);
    point(x+7*age,y+offset-13*age,20,.25*z);
    point(x+7*age,y+offset-13*age,j%3===1?-18:9,.95*z);
   }
  }
  gl.uniform1f(uni.kind,10);
  gl.disableVertexAttribArray(loc.position);gl.disableVertexAttribArray(loc.data);
  gl.vertexAttrib2f(loc.position,v[0]+a*x-b*y,v[1]+b*x+a*y);
  gl.vertexAttrib4f(loc.data,0,0,674,225);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,points.subarray(0,k),gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(loc.spark);gl.vertexAttribPointer(loc.spark,4,gl.FLOAT,false,0,0);
  gl.drawArrays(gl.POINTS,0,k/4);gl.disableVertexAttribArray(loc.spark);
 };
}
