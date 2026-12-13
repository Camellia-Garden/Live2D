import {surface,vertexSource,fragmentSource,makeTrail} from './face-rig.js';
import {director,valuesAt} from './behavior.js';
// Shared by the model inspector and the standalone blog script.
export function createFox({canvas,core,bytes,images,clips,state,controls,signal}){
  const moc=core.Moc.fromArrayBuffer(bytes);if(!moc)throw Error('模型无法加载');
  const model=core.Model.fromMoc(moc);if(!model)throw Error('模型实例创建失败');
  const d=model.drawables,p=model.parameters;
  const diagnostics={maskCounts:Array.from(d.maskCounts),offscreens:model.offscreens.count,blendModes:Array.from(d.blendModes.subarray(0,d.count)),flags:Array.from(d.constantFlags)};
  // The Core wrapper exposes an oversized blendModes view. As in the official
  // Framework, only the first drawableCount entries describe drawables.
  if([...d.maskCounts].some(n=>n!==0)||model.offscreens.count!==0||[...d.blendModes.subarray(0,d.count)].some(n=>n!==0))throw Error('模型含当前检查器尚未支持的遮罩或混合模式，请使用 Cubism Viewer。');
  const index=Object.fromEntries(p.ids.map((id,i)=>[id,i]));
  const set=(id,v)=>{if(!(id in index))throw Error(`缺少参数 ${id}`);const i=index[id];p.values[i]=Math.max(p.minimumValues[i],Math.min(p.maximumValues[i],v));};
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
  if(!gl)throw Error('浏览器未启用 WebGL');
  const shader=(type,code)=>{const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSource));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragmentSource));
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const loc=Object.fromEntries(['position','data','spark'].map(n=>[n,gl.getAttribLocation(program,n)]));
  const uni=Object.fromEntries(['scale','opacity','multiplyColor','screenColor','tex','turn','gaze','ears','earFlick','kind','ribbon','wing','wingSway','brows','expression','lids','posture','breath','tailBend','tailCurl','glow','tassel'].map(n=>[n,gl.getUniformLocation(program,n)]));
  gl.uniform1i(uni.tex,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);
  const textures=images.map(img=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t;});
  model.update();
  const buffers=d.ids.map((_,i)=>surface(d,i,gl)),trail=makeTrail(gl,d,loc,uni);
  const acting=director(canvas,clips,state,{controls,signal});
  const apply=values=>Object.entries(values).forEach(([k,v])=>set(k,v));
  const applyMotion=(t,variant=0)=>{
    acting.reset(t,variant);p.values.set(p.defaultValues);
    const idle=valuesAt(clips.Idle[variant],t);
    Object.assign(acting.pose,{mouth:idle.ParamMouthOpenY,smile:idle.ParamMouthForm,browL:idle.ParamBrowLY,browR:idle.ParamBrowRY});
    apply(idle);
  };
  const render=()=>{
    gl.useProgram(program);
    const pose=acting.pose;
    const breath=p.values[index.ParamBreath];
    gl.uniform1f(uni.breath,breath);
    gl.uniform1f(uni.tailBend,pose.tailBend);
    gl.uniform1f(uni.tailCurl,pose.tailCurl);
    gl.uniform4f(uni.posture,pose.lean,pose.rise,pose.open,pose.tilt);
    gl.uniform2f(uni.lids,p.values[index.ParamEyeLOpen],p.values[index.ParamEyeROpen]);
    gl.uniform2f(uni.turn,pose.yaw,pose.pitch);gl.uniform2f(uni.gaze,pose.gx,pose.gy);
    gl.uniform2f(uni.ears,pose.earL,pose.earR);gl.uniform2f(uni.brows,pose.browL,pose.browR);
    gl.uniform4f(uni.earFlick,pose.flickL,pose.tipL,pose.flickR,pose.tipR);
    gl.uniform1f(uni.ribbon,pose.ribbon);gl.uniform1f(uni.wing,pose.wing);
    gl.uniform1f(uni.glow,pose.glow);gl.uniform1f(uni.tassel,pose.tassel);
    gl.uniform1f(uni.wingSway,pose.wingSway);
    const closed=Math.max(p.values[index.ParamEyeLOpen],p.values[index.ParamEyeROpen])<=.27;
    gl.uniform4f(uni.expression,pose.wide,pose.smile,closed?0:pose.mouth,1-Math.min(1,pose.wide*2));
    const rect=canvas.getBoundingClientRect(),ratio=Math.min(Math.max(devicePixelRatio,1.35),2),w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    const ci=model.canvasinfo,unitsW=ci.CanvasWidth/ci.PixelsPerUnit,unitsH=ci.CanvasHeight/ci.PixelsPerUnit;
    const scale=Math.min(w/unitsW,h/unitsH)*.94;gl.uniform2f(uni.scale,2*scale/w,2*scale/h);
    // Slide the ear roots behind the hair without changing the Core data.
    const orders=model.getRenderOrders(),hair=orders[d.ids.indexOf('Head_Hair_Base_NeedsHiddenSeams')];
    const layer=i=>buffers[i].kind===9?hair-.5:orders[i];
    const order=d.ids.map((_,i)=>i).sort((a,b)=>layer(a)-layer(b));
    for(const i of order){
      if(d.opacities[i]<=0)continue;
      const b=buffers[i];b.bind(loc);gl.uniform1f(uni.kind,b.kind);
      gl.bindTexture(gl.TEXTURE_2D,textures[d.textureIndices[i]]);gl.uniform1f(uni.opacity,d.opacities[i]);
      gl.uniform4fv(uni.multiplyColor,d.multiplyColors.subarray(i*4,i*4+4));
      gl.uniform4fv(uni.screenColor,d.screenColors.subarray(i*4,i*4+4));
      gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0);
    }
    trail(pose,scale/1024);
  };
  const update=()=>{set('ParamOutfit',state.outfit);model.update();render();};
  function hit(e,play){
    const r=canvas.getBoundingClientRect(),unit=.94*Math.min(r.width/1024,r.height/1536);
    const x=(e.clientX-r.left-r.width/2)/unit+512,y=(e.clientY-r.top-r.height/2)/unit+746;
    if(y>15&&y<154&&Math.abs(x-512)>89&&Math.abs(x-512)<206)play('surprise');
    else if(y>=154&&y<440&&Math.abs(x-512)<170)play('wink');
  }
  function advance(dt){
    state.time+=dt;
    apply(acting.step(dt,state.time));
    update();
  }
  function release(){
    model.release?.();
    moc._release?.();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return {moc,model,d,p,diagnostics,acting,apply,applyMotion,render,set,update,hit,advance,release};
}
