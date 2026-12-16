import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,Box3,Raycaster,Mesh,MeshBasicMaterial,DoubleSide,PerspectiveCamera} from 'three'
import {decodeStudio,lighting} from '../src/tour/studio.js'
import {itinerary} from '../src/tour/control.js'
import {tourPlan,blocked,route,clearLine} from '../src/tour/plan.js'
import {software} from '../src/tour/cpu.js'
import {gunzipSync} from 'node:zlib'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url))
const p=tourPlan(JSON.parse(read('residence.json')))
const cat=JSON.parse(read('17/catalog.json'))
const models=cat.files.map(file=>read('17/'+file))
const bytes=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
const batches=(await Promise.all(models.map(b=>decodeStudio(bytes(b))))).flat()
test('Blender geometry, UVs, compact indices and directional light samples survive GLB loading',async()=>{
  assert.equal(cat.unitId,p.unitId)
  const unlimited=await decodeStudio(bytes(gunzipSync(models[0])))
  assert.ok(unlimited.length>0)
  const bounds=new Box3()
  let vertices=0,triangles=0
  const names=new Set()
  for(const {geo,spec,palette} of batches){
    const {position:pos}=geo.attributes
    for(const a of Object.values(geo.attributes))assert.ok(a.array.every(Number.isFinite))
    geo.computeBoundingBox();bounds.union(geo.boundingBox)
    vertices+=pos.count;triangles+=geo.index.count/3
    assert.ok(geo.index.array.every(i=>i<pos.count))
    assert.equal(palette.length,3)
    for(const array of palette)assert.equal(array.length,pos.count*3)
    if(spec.map)names.add(spec.map)
  }
  assert.equal(vertices,cat.vertices);assert.equal(triangles,cat.triangles)
  assert.deepEqual([...names].sort(),cat.textures)
  for(const name of names)assert.equal(read('17/'+name+'.jpg').readUInt16BE(),0xffd8)
  assert.ok(bounds.max.x>=p.x2-.01&&bounds.max.x<p.x2+.5)
  assert.ok(bounds.min.z<=p.stop+.01&&bounds.max.z>=p.Z-.01)
  assert.ok(bounds.max.y>=p.H-.01&&bounds.max.y<p.H+.5)
  assert.ok(models.reduce((n,b)=>n+b.length,0)<2000000)
})
test('Day, amber and night use distinct baked radiance and can switch back without drift',()=>{
  const o=batches.find(b=>b.spec.map==='parquet')
  const readout=k=>{lighting(batches,k);return o.geo.attributes.color.array.slice()}
  const [day,amber,night,again]=[0,1,2,0].map(readout)
  assert.deepEqual(again,day)
  assert.notDeepEqual(day,amber);assert.notDeepEqual(amber,night)
  assert.ok(night.reduce((s,c)=>s+c)<day.reduce((s,c)=>s+c))
})
test('The actual Blender doorways and all film segments clear the camera at eye height',()=>{
  const solid=new MeshBasicMaterial({side:DoubleSide})
  const objects=batches.map(({geo})=>new Mesh(geo,solid))
  const shots=itinerary(p)
  let from=p.points.entrance
  for(const to of [p.points.lounge,...shots,p.points.lounge,p.points.balcony,p.points.entrance]){
    assert.equal(blocked(p,to.x,to.z),null)
    const path=route(p,from,to)
    assert.ok(path.length>=2)
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j]
      assert.ok(clearLine(p,a,b))
      const dir=new Vector3(b.x-a.x,0,b.z-a.z),length=dir.length()
      const ray=new Raycaster(new Vector3(a.x,p.eye,a.z),dir.normalize(),0,length)
      const hit=ray.intersectObjects(objects,false)[0]
      assert.ok(!hit,'camera blocked at '+JSON.stringify(hit?.point))
    }
    from=to
  }
  solid.dispose()
})
test('CPU renderer draws the real model and refreshes colors on a light change',()=>{
  const camera=new PerspectiveCamera(60,1.5,.035,300),l=p.points.lounge
  camera.position.set(l.x,p.eye,l.z);camera.rotation.set(l.pitch,-l.yaw,0,'YXZ');camera.updateMatrixWorld()
  let pixels
  const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(b){pixels=b.data.slice()}}
  const renderer=software({getContext:()=>ctx},batches)
  const render=k=>{
    lighting(batches,k);renderer.refresh([212,223,234]);renderer.render(camera,240,160)
    return pixels
  }
  const a=render(0),b=render(2)
  assert.ok(new Set(a).size>100)
  assert.ok(a.filter((x,i)=>Math.abs(x-b[i])>10).length>a.length*.3)
})
