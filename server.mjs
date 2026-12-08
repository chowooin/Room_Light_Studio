import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const cwd=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(cwd,process.argv[2]||'.');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.glsl':'text/plain; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};
const server=http.createServer(async (req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const target=path.resolve(root,`.${pathname==='/'?'/index.html':pathname}`);
    if(target!==root&&!target.startsWith(root+path.sep)){
      res.writeHead(403);res.end('Forbidden');return;
    }
    if((await stat(target)).isDirectory()){
      res.writeHead(403);res.end('Forbidden');return;
    }
    const data=await readFile(target);
    res.writeHead(200,{'content-type':types[path.extname(target)]||'application/octet-stream','cache-control':'no-store'});
    res.end(data);
  }catch{
    res.writeHead(404,{'content-type':'text/plain; charset=utf-8'});res.end('Not Found');
  }
});
server.listen(Number(process.env.PORT)||5173,'127.0.0.1',()=>{
  console.log(`Room Light Studio: http://localhost:${Number(process.env.PORT)||5173}/`);
});
