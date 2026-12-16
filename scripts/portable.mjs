// Optional file:// edition for a sales laptop. No route rewrites or embedded
// assets enter the regular split-chunk web build.
import {build} from 'vite'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'

const out=process.argv[2]||'dist/Ayvon-Studio.html'
const read=path=>readFileSync('public/'+path)
const catalog=JSON.parse(read('17/catalog.json'))
const embedded=Object.fromEntries(['residence.json','17/catalog.json',
  ...catalog.files.map(x=>'17/'+x),...catalog.textures.map(s=>'17/'+s+'.jpg')]
  .map(path=>['/'+path,read(path).toString('base64')]))
const cover='data:image/webp;base64,'+read('17/salon.webp').toString('base64')
const logo='data:image/svg+xml;base64,'+read('ayvon.svg').toString('base64')
const plugin={
  name:'ayvon-local-files',enforce:'pre',
  transform(code,id){
    if(!id.includes('/src/')||id.includes('/node_modules/'))return
    if(id.endsWith('/tour/tour.css'))return code.replace("url('/17/salon.webp')","var(--offline-cover)")
    if(!/\.[jt]sx?$/.test(id))return
    return code.replaceAll('location.search','localRoute().search')
      .replaceAll('location.pathname','localRoute().pathname')
      .replace("history.replaceState(null,'',target)","history.replaceState(null,'','#'+target)")
      .replaceAll('src="/ayvon.svg"','src={logo}').replace('src="/17/salon.webp"','src={cover}')
      .replace(/\bfetch\(/g,'readEmbedded(')
  }
}
const [bundle]=await build({
  configFile:false,publicDir:false,plugins:[plugin],
  define:{'process.env.NODE_ENV':'"production"'},
  build:{write:false,lib:{entry:'src/main.jsx',formats:['iife'],name:'Residence'},
    cssCodeSplit:false,rollupOptions:{output:{inlineDynamicImports:true}}}
})
const code=bundle.output.find(f=>f.type==='chunk').code
const style=bundle.output.find(f=>f.fileName.endsWith('.css')).source
const bootstrap=`
const cover=${JSON.stringify(cover)},logo=${JSON.stringify(logo)}
const files=${JSON.stringify(embedded)}
document.documentElement.style.setProperty('--offline-cover','url("'+cover+'")')
const localRoute=()=>new URL(location.hash.slice(1)||'/xonadon/17/','https://ayvon.invalid')
async function readEmbedded(name,{signal}={}){
  signal?.throwIfAborted()
  if(!Object.hasOwn(files,name))throw Error(name)
  const raw=atob(files[name]),data=new Uint8Array(raw.length)
  for(let i=0;i<data.length;i++)data[i]=raw.charCodeAt(i)
  const type=name.endsWith('.jpg')?'image/jpeg':name.endsWith('.json')?'application/json':'application/gzip'
  return new Response(data,{headers:{'Content-Type':type}})
}
addEventListener('click',event=>{
  const target=event.target.closest('a')?.getAttribute('href')
  if(!target?.startsWith('/'))return
  event.preventDefault()
  location.hash=target
})
addEventListener('hashchange',()=>location.reload());
`
const html=readFileSync('index.html','utf8').replace('/ayvon.svg',logo)
  .replace('</head>',()=>'<style>'+style+'</style></head>')
  .replace(/<script type="module".*?<\/script>/,()=>'<script>(()=>{'+bootstrap+code.replace(/<\/script/gi,'<\\/script')+'\n})()</script>')
mkdirSync(dirname(out),{recursive:true})
writeFileSync(out,html)
console.log(out,Buffer.byteLength(html),'bytes')
