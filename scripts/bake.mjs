// Optional offline rebuild of the static diffuse-light cache. Nothing from
// this script or the compiler is shipped on the runtime code path.
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {tourPlan} from '../src/tour/plan.js'
import {room} from '../src/tour/room.js'
import data from '../public/residence.json' with {type:'json'}
const work=mkdtempSync(tmpdir()+'/ayvon-')
try{
 const list=room(tourPlan(data)),vertices=[],triangles=[]
 for(const {geo,spec} of list){
   const offset=vertices.length/7
   const p=geo.attributes.position,n=geo.attributes.normal
   for(let i=0;i<p.count;i++)vertices.push(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),spec.power||0)
   if(!spec.alpha)for(const index of geo.index.array)triangles.push(index+offset)
 }
 writeFileSync(work+'/in',Buffer.concat([Buffer.from(new Uint32Array([vertices.length/7,triangles.length/3]).buffer),Buffer.from(new Float32Array(vertices).buffer),Buffer.from(new Uint32Array(triangles).buffer)]))
 execFileSync('g++',['-std=c++17','-Ofast','-fopenmp','scripts/light.cpp','-o',work+'/trace'])
 execFileSync(work+'/trace',[work+'/in',work+'/out'],{stdio:'inherit',env:{...process.env,OMP_NUM_THREADS:'8'}})
 const bytes=readFileSync(work+'/out')
 if(bytes.length!==vertices.length/7*3)throw Error('Invalid light cache')
 writeFileSync('public/ayvon17.light',bytes)
}finally{rmSync(work,{recursive:true,force:true})}
