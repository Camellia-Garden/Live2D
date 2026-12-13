const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const url='http://127.0.0.1:18741/';
function ready(){return new Promise(resolve=>{
 const req=http.get(url,res=>{let body='';res.setEncoding('utf8');res.on('data',chunk=>body+=chunk);res.on('end',()=>resolve(res.statusCode===200&&body.includes('preview.js')));});
 req.on('error',()=>resolve(false));req.setTimeout(1500,()=>req.destroy());
});}
(async()=>{
 if(!fs.existsSync(path.join(__dirname,'vendor/live2dcubismcore.min.js')))require('../scripts/build-widget.cjs');
 fs.mkdirSync(path.resolve(__dirname,'../checks'),{recursive:true});
 if(!await ready()){
  const log=fs.openSync(path.resolve(__dirname,'../checks/preview-server.log'),'a');
  const child=spawn(process.execPath,[path.join(__dirname,'serve.cjs')],{cwd:__dirname,detached:true,windowsHide:true,stdio:['ignore',log,log]});
  child.on('error',error=>console.error(error.message));child.unref();fs.closeSync(log);
  let started=false;for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,250));if(await ready()){started=true;break;}}
  if(!started)throw Error('本地预览启动失败，请查看 production/checks/preview-server.log');
 }
 console.log(url);
 if(!process.argv.includes('--no-open')){
  const child=spawn('cmd.exe',['/d','/c','start','',url],{windowsHide:true,stdio:'ignore'});child.unref();
 }
})().catch(error=>{console.error(error.message);process.exitCode=1;});
