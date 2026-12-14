import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Raycaster,MathUtils} from 'three'
import {buildZones} from '../src/zones.js'
import {cameraBearing,exteriorEdges} from '../src/facades.js'
import {selectionFromQuery,buildingHref,findUnits} from '../src/inventory.js'
import data from '../public/residence.json' with {type:'json'}

const {layout,apartments,floorHeight:h}=data
const slots=Object.values(layout.slots)
const sides={NW:['north','west'],NE:['east','north'],SW:['south','west'],SE:['east','south']}
const edges=points=>points.map((a,i)=>[a,points[(i+1)%points.length]])
const area=points=>Math.abs(edges(points).reduce((s,[[x,z],[u,v]])=>s+x*v-z*u,0))/2
const contains=(poly,x,y)=>edges(poly).filter(([[a,b],[c,d]])=>(b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b)).length%2===1
const doorOnWall=(poly,[x,z])=>edges(poly).some(([[a,b],[c,d]])=>z===b&&b===d&&x-.55>=Math.min(a,c)&&x+.55<=Math.max(a,c))

test('complete floor partition without holes, overlaps or disconnected entries',()=>{
  const polygons=[...slots.map(s=>s.outline),...layout.entrances.map(e=>e.hall)]
  const mids=axis=>{
    const coords=[...new Set(polygons.flat().map(p=>p[axis]))].sort((a,b)=>a-b)
    return coords.slice(1).map((n,i)=>(coords[i]+n)/2)
  }
  for(const x of mids(0))for(const z of mids(1))
    assert.equal(polygons.filter(p=>contains(p,x,z)).length,1)
  assert.ok(Math.abs(polygons.reduce((s,p)=>s+area(p),0)-4*layout.halfWidth*layout.halfDepth)<1e-6)
  for(const e of layout.entrances){
    assert.ok(contains(e.hall,(e.portal[0]+e.portal[1])/2,layout.halfDepth-.01))
    for(const [x,z,w,d] of [e.lift,e.stairs]){
      for(const u of [x,x+w])for(const v of [z,z+d])assert.ok(contains(e.hall,u,v))
    }
    assert.ok(e.stairs[1]+e.stairs[3]<=e.lift[1])
    for(let f=1;f<=8;f++)assert.equal(findUnits(data,f,0,'',e.entranceId).length,2)
  }
})
test('32 plan areas, entry doors, slot order and URL round trips',()=>{
  for(const u of apartments){
    const slot=layout.slots[u.slotId]
    assert.equal(u.slotId,{A:'NW',B:'NE',C:'SW',D:'SE'}[u.plan])
    assert.ok(Math.abs(area(slot.outline)-data.plans[u.plan].area)<.00001)
    assert.ok(doorOnWall(slot.outline,slot.door))
    assert.ok(doorOnWall(layout.entrances.find(e=>e.entranceId===u.entranceId).hall,slot.door))
    assert.deepEqual(exteriorEdges(layout,u.slotId).map(e=>e.side).sort(),sides[u.slotId])
    for(const entrance of [0,u.entranceId]){
      const url=new URL(buildingHref(u,entrance),'https://example.test')
      assert.deepEqual(selectionFromQuery(data,url.search),{floor:u.floorId,unit:u,entrance,cut:false})
    }
  }
  assert.equal(selectionFromQuery(data,'?unit=33').unit,null)
  assert.equal(selectionFromQuery(data,'?unit=20&podyezd=1').entrance,0)
})
for(const [width,height] of [[900,936],[390,414]]){
  test(width+'px canvas — both facades of every flat, filters and portal occlusion',()=>{
    const zones=buildZones(data)
    const fov=MathUtils.radToDeg(2*Math.atan(height/(2*Math.min(1.975*height,1.96*width))))
    const camera=new PerspectiveCamera(fov,width/height,.1,440)
    const ray=new Raycaster()
    const aim=(az,center,distance,pitch=0)=>{
      camera.position.set(Math.sin(az)*distance*Math.cos(pitch),center+distance*Math.sin(pitch),Math.cos(az)*distance*Math.cos(pitch))
      camera.lookAt(0,center,0);camera.updateMatrixWorld()
    }
    const shoot=(m,dx,dy)=>{
      const ndc=m.localToWorld(m.position.clone().set(dx,dy,0)).project(camera)
      assert.ok(Math.max(Math.abs(ndc.x),Math.abs(ndc.y))<1)
      ray.setFromCamera(ndc,camera)
    }
    assert.equal(zones.byUnit.size,32)
    assert.equal(new Set(zones.meshes.map(m=>m.geometry)).size,1)
    for(const u of apartments){
      const pair=zones.byUnit.get(u.unitId)
      assert.equal(pair.length,2)
      for(const m of pair){
        const n=m.userData.normal
        for(const headOn of [true,false]){
          if(headOn)aim(Math.atan2(n.x,n.z),data.floors*h*.503,81,-.083)
          else aim(cameraBearing(layout,u),(u.floorId-.5)*h+1.35,65,u.floorId===1?.056:0)
          for(const [x,y] of [[-.35,.19],[.32,-.29],[0,0]]){
            shoot(m,x,y)
            const hit=zones.pick(ray)
            for(const key of ['unitId','floorId','entranceId'])assert.equal(hit[key],u[key])
            assert.equal(hit.side,m.userData.side)
            assert.equal(zones.pick(ray,u.entranceId),hit)
            assert.equal(zones.pick(ray,3-u.entranceId),null)
          }
        }
      }
    }
    aim(0,h*4,81)
    for(const m of zones.meshes.filter(m=>!m.userData.unitId)){
      shoot(m,0,0)
      assert.equal(zones.pick(ray),m.userData.floorId===1?m.userData:null)
    }
    zones.dispose()
  })
}
