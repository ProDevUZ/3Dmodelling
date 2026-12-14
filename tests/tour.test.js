import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,PerspectiveCamera} from 'three'
import data from '../public/residence.json' with {type:'json'}
import {exteriorEdges} from '../src/facades.js'
import {tourPlan,blocked,move,route,clearLine,roomAt,radius} from '../src/tour/plan.js'
import {room} from '../src/tour/room.js'
import {neighborhood} from '../src/tour/neighborhood.js'
import {control} from '../src/tour/control.js'
const p=tourPlan(data)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)

test('Only 17 qualifies for the A / NW tour on the fifth floor',()=>{
  const units=data.apartments.filter(a=>a.unitId===p.unitId)
  assert.equal(units.length,1)
  const [a]=units
  assert.deepEqual([a.unitId,a.plan,a.floorId,a.entranceId],[17,'A',5,1])
  assert.deepEqual(exteriorEdges(data.layout,a.slotId).map(x=>x.side).sort(),['north','west'])
  close(p.level,13.4);close(p.eye,1.58)
  assert.ok(p.points.balcony.z<0 && p.points.balcony.yaw<0)
  assert.throws(()=>tourPlan({...data,walkthrough:{...data.walkthrough,unitId:18}}))
})
test('Floor areas and both window spans are derived from the A drawing',()=>{
  close(p.W*p.D,21.6);close(p.W*p.B,3.2)
  close((p.Z-p.D-p.T)*(p.x2-p.x1),7.2)
  close(p.NW[0],9*p.W/104);close(p.NW[1],43*p.W/104)
  close(p.SW[0],24*p.D/89);close(p.SW[1],66*p.D/89)
  close(p.E-p.A,19*p.W/104)
  assert.ok(p.NW[1]<p.A && p.R-p.L>2*radius && p.E-p.A>2*radius)
  for(const [x,z] of [[p.x2-.23,p.bath],[p.x1+.23,p.kit],[p.front,p.Z-.23],[p.bed,p.D+p.T+.23]])assert.equal(blocked(p,x,z),null)
})
test('All six room transitions are connected, with clear segments even through door jambs',()=>{
  for(const a of Object.values(p.points))for(const b of Object.values(p.points)){
    if(a===b)continue
    const path=route(p,a,b)
    assert.ok(path.length>=2);assert.deepEqual(path.at(-1),b)
    for(let i=1;i<path.length;i++)assert.ok(clearLine(p,path[i-1],path[i]))
  }
})
test('Manual uninterrupted walk from the hall, past the table, through the open balcony door',()=>{
  const q={...p.points.entrance}
  assert.equal(roomAt(p,q),'Dahliz')
  assert.equal(move(p,q,0,3.86-q.z),'')
  assert.equal(roomAt(p,q),'Mehmonxona')
  assert.equal(move(p,q,2.96-q.x,0),'')
  assert.equal(move(p,q,0,p.points.balcony.z-q.z),'')
  assert.equal(roomAt(p,q),'Balkon')
  assert.equal(move(p,q,0,2),'')
  assert.equal(roomAt(p,q),'Mehmonxona')
})
for(const [label,x,z,dx,dz] of [
  ['Devor',3.8,1.65,0,-10],['Deraza',1.5,1,0,-10],
  ['Divan',1.42,2,-10,0],['Stol',3,2,-10,0],['TV tumba',3,2,10,0],
  ['Javon',5.8,6,0,10],['Panjara',2.95,1,0,-10]
])test('Large and repeated inputs cannot penetrate '+label,()=>{
  const q={x,z}
  assert.equal(blocked(p,x,z),null)
  assert.equal(move(p,q,dx,dz),label)
  const stopped={...q}
  for(let i=0;i<10;i++)assert.equal(move(p,q,dx,dz),label)
  assert.deepEqual(q,stopped)
  assert.equal(blocked(p,q.x,q.z),null)
  if(label==='Panjara')assert.ok(q.z>=p.stop+radius&&q.z<p.stop+radius+.032)
})
test('Diffuse light cache contains three values per vertex of this exact mesh count',()=>{
  const bytes=readFileSync(new URL('../public/ayvon17.light',import.meta.url))
  const geometry=room(p)
  assert.equal(bytes.length,geometry.reduce((s,{geo})=>s+geo.attributes.position.count*3,0))
  assert.ok(new Set(bytes).size>160)
  for(const {geo} of geometry)geo.dispose()
})
test('Real exterior meshes at distinct depths show distance-dependent parallax',()=>{
  const items=neighborhood(p,data)
  const center=({geo})=>{geo.computeBoundingBox();return geo.boundingBox.getCenter(new Vector3())}
  const road=items.find(b=>b.spec.map==='road'&&b.spec.repeat[0]===15)
  const windows=items.filter(b=>b.spec.map==='windows').map(center)
  const near=center(road),far=windows.find(v=>v.z<-40&&Math.abs(v.x)<10)
  assert.ok(far);close(near.z,-24+data.layout.halfDepth+p.stop)
  assert.ok(near.y<-13 && near.z<-15)
  const camera=new PerspectiveCamera(60,1.5,.035,300)
  function shift(v){
    function screen(x){
      camera.position.set(x,p.eye,p.points.balcony.z)
      camera.updateMatrixWorld()
      return v.clone().project(camera).x
    }
    return Math.abs(screen(2.65)-screen(3.25))
  }
  assert.ok(shift(near)>shift(far)*2)
  assert.ok(shift(far)>0)
  for(const {geo} of items)geo.dispose()
})
test('Reduced motion snaps to the requested room in one draw, with no animation queue',t=>{
  const ui=Object.assign(new EventTarget(),{clientWidth:390,clientHeight:844,focus(){},firstChild:{style:{}}})
  const queue=[]
  const globals={window:ui,devicePixelRatio:3,requestAnimationFrame:fn=>queue.push(fn),cancelAnimationFrame(){},matchMedia:()=>({matches:true}),ResizeObserver:class{observe(){}disconnect(){}}}
  for(const [name,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,name)
    Object.defineProperty(globalThis,name,{value,configurable:true})
    t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name]})
  }
  const ac=new AbortController(),draws=[]
  const renderer={render(camera,w,h){draws.push(camera.position.clone());assert.ok(w*h<=2245000)}}
  const api=control({plan:p,renderer,canvas:ui,stick:ui,gl:true,signal:ac.signal,message(){},setCurrent(){},fail:assert.fail})
  queue.shift()(0)
  api.go('balcony');queue.shift()(20)
  assert.equal(queue.length,0)
  close(draws[1].z,p.points.balcony.z);close(draws[1].y,p.eye)
  ac.abort();api.destroy()
})

test('Phone buffers retain all triangles, correct irradiance offsets and compact indices',async()=>{
  const {mergeParts}=await import('../src/tour/scene.js')
  const light=readFileSync(new URL('../public/ayvon17.light',import.meta.url))
  const parts=room(p),street=neighborhood(p,data)
  const count=a=>a.reduce((n,{geo})=>n+geo.index.count,0)
  assert.throws(()=>mergeParts(parts,light.subarray(3),()=>null))
  const batches=[...mergeParts(parts,light,()=>null),...mergeParts(street,null,()=>null)]
  assert.equal(count(batches),count(parts)+count(street))
  assert.ok(batches.length<55)
  for(const {geo} of batches){
    assert.ok(geo.index.array instanceof Uint16Array)
    assert.ok(geo.index.array.every(n=>n<geo.attributes.position.count))
    for(const a of Object.values(geo.attributes))assert.ok(a.array.every(Number.isFinite))
    geo.dispose()
  }
})
