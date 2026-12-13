const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png'};
http.createServer((req,res)=>{
  try {
    const url = new URL(req.url,'http://127.0.0.1');
    const route = decodeURIComponent(url.pathname === '/' ? '/preview/index.html' : url.pathname);
    const file = path.resolve(root, '.' + route);
    if (!file.startsWith(root + path.sep)) {res.writeHead(403).end();return;}
    fs.stat(file,(error,stat)=>{
      if(error || !stat.isFile()){res.writeHead(404).end('Not found');return;}
      res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
      fs.createReadStream(file).pipe(res);
    });
  } catch {res.writeHead(400).end('Bad request');}
}).listen(18741,'127.0.0.1',()=>console.log('FoxSpirit preview: http://127.0.0.1:18741/'));
