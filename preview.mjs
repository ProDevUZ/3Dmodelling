// Local static preview. Only packaged regular files under dist/ may be read.
import {createServer} from 'node:http'
import {readFile,readdir} from 'node:fs/promises'
import {join,relative,sep,extname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('./dist/',import.meta.url)),files=new Map()
const mime={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.light':'application/octet-stream','.gz':'application/gzip','.webp':'image/webp','.jpg':'image/jpeg'}
async function index(dir){
  for(const e of await readdir(dir,{withFileTypes:true})){
    const file=join(dir,e.name)
    if(e.isDirectory())await index(file)
    if(!e.isFile()||!mime[extname(file)])continue
    const key='/'+relative(root,file).split(sep).join('/')
    files.set(key,file)
    if(key.endsWith('/index.html')){
      files.set(key.slice(0,-10),file)
      if(key!=='/index.html')files.set(key.slice(0,-11),file)
    }
  }
}
await index(root)
export async function serve(req,res){
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','no-store')
  if(!['HEAD','GET'].includes(req.method))return res.writeHead(405).end()
  const file=files.get(req.url.split('?')[0])
  if(!file)return res.writeHead(404).end('Topilmadi')
  try{
    const bytes=await readFile(file)
    res.writeHead(200,{'Content-Type':mime[extname(file)],'Content-Length':bytes.byteLength})
    res.end(req.method==='HEAD'?undefined:bytes)
  }catch{res.writeHead(500).end('Fayl ochilmadi')}
}
if(resolve(process.argv[1]||'')===fileURLToPath(import.meta.url)){
  const host='127.0.0.1',port=Number(process.argv[2]||4173)
  const server=createServer(serve)
  server.on('error',e=>{
    console.error(e.code==='EADDRINUSE'?'Port band. Boshqa port uchun node preview.mjs '+(port+1):e.message)
    process.exitCode=1
  })
  server.listen(port,host,()=>{
    const base='http://'+host+':'+server.address().port
    console.log('Ayvon Residence · №17\n'+base+'/?unit=17\n'+base+'/xonadon/17/\nTo‘xtatish uchun Ctrl+C')
  })
}
