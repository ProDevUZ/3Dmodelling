import {BufferGeometry,BufferAttribute,Color} from 'three'
import {surfaces} from './maps.js'
import {neighborhood} from './neighborhood.js'
import {room} from './room.js'

const exposed=a=>a<.815?a:.815+.185*(1-Math.exp(-5.405*(a-.815)))

// Reserve one typed buffer per material and attribute. Keep the light
// offset per original mesh because grouping changes the order of parts.
export function mergeParts(parts,cache,maps){
  const groups=new Map(),outside=!cache
  let offset=0
  for(const part of parts){
    const {spec:m,geo}=part
    const key=[m.map,!!m.two,m.rough,m.metal,m.alpha,m.cut].join('|')
    if(!groups.has(key))groups.set(key,{spec:m,vertices:0,indices:0,items:[]})
    const group=groups.get(key)
    group.vertices+=geo.attributes.position.count
    group.indices+=geo.index.count
    group.items.push({part,offset})
    offset+=geo.attributes.position.count*3
  }
  if(cache&&offset!==cache.length)throw Error('Yorug‘lik geometriyaga mos emas')
  return Array.from(groups.values(),({spec,vertices,indices,items})=>{
    const P=new Float32Array(vertices*3),N=new Float32Array(vertices*3)
    const C=new Float32Array(vertices*3),U=new Float32Array(vertices*2)
    const F=vertices>65534?new Uint32Array(indices):new Uint16Array(indices)
    let base=0,index=0
    for(const {part,offset} of items){
      const {geo,spec:m}=part
      const {position:p,normal:n,uv}=geo.attributes
      const [rx,ry]=m.repeat||[1,1]
      const col=new Color(m.color).toArray()
      P.set(p.array,base*3);N.set(n.array,base*3)
      for(let i=0;i<p.count;i++){
        const j=(base+i)*3,k=(base+i)*2
        if(outside){
          const sun=Math.max(0,-.68*N[j]+.61*N[j+1]-.35*N[j+2])
          const sky=m.sky||m.cut||m.alpha?1:.71+sun*.81+N[j+1]*.146
          for(let s=0;s<3;s++)C[j+s]=col[s]*sky
        }else{
          for(let s=0;s<3;s++){
            const intensity=cache[offset+3*i+s]/255
            C[j+s]=exposed(col[s]*4*intensity*intensity)
          }
        }
        U[k]=uv.getX(i)*rx;U[k+1]=uv.getY(i)*ry
      }
      for(const v of geo.index.array)F[index++]=base+v
      base+=p.count;geo.dispose()
    }
    const geo=new BufferGeometry()
    for(const [name,list,stride] of [['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])
      geo.setAttribute(name,new BufferAttribute(list,stride))
    geo.setIndex(new BufferAttribute(F,1))
    return {geo,spec,texture:maps(spec.map)}
  })
}
export async function createScene(plan,data,mobile,signal,software){
  const req=await fetch('/ayvon17.light',{signal})
  if(!req.ok)throw Error('Yorug‘lik fayli topilmadi')
  const cache=new Uint8Array(await req.arrayBuffer())
  const maps=surfaces(mobile,software)
  const batches=mergeParts(room(plan),cache,maps)
  batches.push(...mergeParts(neighborhood(plan,data),null,maps))
  return batches.sort((a,b)=>Number(!!a.spec.alpha)-Number(!!b.spec.alpha))
}
