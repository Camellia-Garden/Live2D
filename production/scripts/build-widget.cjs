// Run with Node. Keep the Core inside the widget for distribution.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),out=path.join(root,'widget','fox-spirit.js');
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/^\uFEFF/,'');
const start='const core=(function(module,exports,define){',end='return Live2DCubismCore;})();';
const vendor=path.join(root,'preview/vendor/live2dcubismcore.min.js');
if(!fs.existsSync(vendor)){
 const packed=read('widget/fox-spirit.js'),a=packed.indexOf(start+'\n'),b=packed.indexOf('\n'+end,a);
 if(a<0||b<a)throw Error('Cannot find the embedded Cubism Core');
 const core=packed.slice(a+start.length+1,b);
 if(require('node:crypto').createHash('sha256').update(core).digest('hex')!=='8741f739779b5d5210872bd3d7d99f0f1e56e6c87409e7d26d6bb4b80aa1ef47')throw Error('Unexpected Cubism Core checksum');
 fs.writeFileSync(vendor,core,{flag:'wx'});
}
const asset=file=>path.join(root,'model/export',file);
const binary=file=>fs.readFileSync(asset(file)).toString('base64');
const json=file=>JSON.parse(fs.readFileSync(asset(file),'utf8'));
const refs=json('FoxSpirit.model3.json').FileReferences,secondary=json('motions/secondary.json');
const clips=Object.fromEntries(Object.entries(refs.Motions).map(([group,list])=>[group,list.map(({File})=>{
 const clip=json(File);
 clip.tracks=secondary[path.basename(File,'.motion3.json')]||{};
 return clip;
})]));
const inline=file=>{
 const code=read('preview/'+file).replace(/^import \{[^}]+\} from '[^']+';[\r\n]+/gm,'').replace(/^export (?=function |const )/gm,'');
 if(/^(?:import|export) /m.test(code))throw Error('Unhandled module syntax in '+file);
 return code;
};
const source=[
 '/* Camellia Garden | FoxSpirit | standalone blog widget */',
 '(function(script){',
 'if(!script || document.getElementById("camellia-fox"))return;',
 // Keep the vendor file and its notice intact. Isolate UMD from site loaders.
 start,
 read('preview/vendor/live2dcubismcore.min.js'),
 end,
 inline('face-rig.js'),inline('behavior.js'),inline('renderer.js'),
 'function assets(){return '+JSON.stringify({moc:binary(refs.Moc),textures:refs.Textures.map(binary),clips})+';}',
 read('widget/mount.js'),
 '})(document.currentScript);'
].join('\n');
new vm.Script(source,{filename:'fox-spirit.js'});
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out+'.tmp',source);
fs.renameSync(out+'.tmp',out);
console.log(out,fs.statSync(out).size,'bytes');
