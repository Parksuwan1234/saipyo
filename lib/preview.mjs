import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {extname,resolve,sep} from 'node:path'
const dir=fileURLToPath(new URL('../docs/',import.meta.url))
const media={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8'}
const port=Number(process.env.PORT||41863)
createServer(async (req,res)=>{
 try{
  if(!['GET','HEAD'].includes(req.method)||!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))throw Error()
  const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  let path=resolve(dir,'.'+p)
  if(path!==resolve(dir)&&!path.startsWith(resolve(dir)+sep))throw Error()
  if((await stat(path)).isDirectory()){
   if(!p.endsWith('/')){res.writeHead(308,{location:encodeURI(p)+'/'});res.end();return}
   path=resolve(path,'index.html')
  }
  const f=await readFile(path)
  res.writeHead(200,{'Content-type':media[extname(path)]||'application/octet-stream','Cache-control':'no-store','Content-length':f.length,'X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:f)
 }catch{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('페이지를 찾지 못했습니다.')}
}).listen(port,'127.0.0.1',()=>console.log('미리보기 http://127.0.0.1:'+port+'/'))
