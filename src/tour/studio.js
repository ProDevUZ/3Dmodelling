import {BufferGeometry,BufferAttribute,DoubleSide} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const base='/17/'
async function fetchFile(file,signal){
  const response=await fetch(base+file,{signal})
  if(!response.ok)throw Error('Interyer fayli ochilmadi: '+file)
  return response
}

async function fabric(file,mobile,software,signal){
  const blob=await (await fetchFile(file+'.jpg',signal)).blob()
  const url=URL.createObjectURL(blob)
  try{
    const img=new Image()
    img.src=url
    await img.decode()
    const size=Math.min(img.width,mobile?512:1024)
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    const ctx=canvas.getContext('2d')
    ctx.drawImage(img,0,0,size,size)
    return software?{pixels:ctx.getImageData(0,0,size,size).data,size}:{canvas,size}
  }finally{URL.revokeObjectURL(url)}
}

export async function decodeStudio(buffer){
  // A host may already have sent the gzip payload as Content-Encoding.
  if(new Uint8Array(buffer,0,1)[0]===31){
    const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
    buffer=await new Response(stream).arrayBuffer()
  }
  const {scene}=await new GLTFLoader().parseAsync(buffer,'')
  const batches=[]
  scene.updateMatrixWorld()
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return
    const {geometry:g,material:m}=mesh
    const {position:p,normal:n,uv}=g.attributes
    const N=p.count,P=new Float32Array(N*3),U=new Float32Array(N*2),V=new Float32Array(N*3)
    const geo=new BufferGeometry(),scale=mesh.matrixWorld.elements[0]
    const lights=['_day','_gold','_night'].map(k=>g.attributes[k])
    const palette=lights.map(()=>new Uint8Array(N*3))
    const base=m.color.toArray()
    for(let i=0;i<N;i++){
      const j=3*i
      P[j]=scale*p.getX(i);P[j+1]=scale*p.getY(i);P[j+2]=scale*p.getZ(i)
      V[j]=n.getX(i);V[j+1]=n.getY(i);V[j+2]=n.getZ(i)
      U[i*2]=uv.getX(i)*4;U[i*2+1]=1-uv.getY(i)*4
      for(let k=0;k<3;k++)for(let s=0;s<3;s++){
        const energy=6*lights[k].getComponent(i,s)**2
        const c=base[s]*energy*(m.userData.glow?1:[1,.86,.34][k])
        // Soft shoulder, then store linear light with square-root encoding.
        const t=c<.82?c:.82+.18*(1-Math.exp(-5.55*(c-.82)))
        palette[k][j+s]=Math.round(255*Math.sqrt(t))
      }
    }
    for(const [key,buf,count] of [['position',P,3],['normal',V,3],['uv',U,2],['color',new Float32Array(3*N),3]])
      geo.setAttribute(key,new BufferAttribute(buf,count))
    geo.setIndex(g.index)
    const spec={name:m.name,map:m.userData.ayvonMap,rough:m.roughness,metal:m.metalness,
      two:m.side===DoubleSide,alpha:m.transparent?m.opacity:0,glow:m.userData.glow}
    batches.push({geo,spec,palette})
    g.dispose();m.dispose()
  })
  return batches
}
export async function studio(unitId,mobile,software,signal){
  const catalog=await (await fetchFile('catalog.json',signal)).json()
  if(catalog.unitId!==unitId)throw Error('Xonadon mos emas')
  const [sections,images]=await Promise.all([
    Promise.all(catalog.files.map(async file=>decodeStudio(await (await fetchFile(file,signal)).arrayBuffer()))),
    Promise.all(catalog.textures.map(file=>fabric(file,mobile,software,signal)))
  ])
  const batches=sections.flat()
  for(const b of batches)b.texture=images[catalog.textures.indexOf(b.spec.map)]
  return batches
}

export const haze=[[212,223,234],[238,175,142],[38,55,89]]
const city=[[1,1,1],[1,.59,.37],[.047,.076,.173]]
export function lighting(batches,k){
  for(const b of batches){
    const {geo,spec,palette}=b,c=geo.attributes.color
    if(palette){
      const src=palette[k]
      for(let i=0;i<src.length;i++)c.array[i]=(src[i]/255)**2
    }else if(spec.map==='sky'||spec.map==='windows'){
      b.texture?.setTime?.(k)
    }else{
      b.original??=c.array.slice()
      const tint=city[k]
      for(let i=0;i<c.array.length;i++)c.array[i]=b.original[i]*tint[i%3]
    }
    c.needsUpdate=true
  }
}
