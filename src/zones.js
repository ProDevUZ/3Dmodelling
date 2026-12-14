import {PlaneGeometry,Mesh,MeshBasicMaterial,Vector3} from 'three'
import {exteriorEdges} from './facades.js'

// Each zone is a single-sided quad sharing geometry and material. Its world
// corners serve as the highlight too. Back-facing zones cannot be picked.
export function buildZones(data){
  const geometry=new PlaneGeometry(1,1)
  const surface=new MeshBasicMaterial()
  const meshes=[]
  const byUnit=new Map()
  const {layout,floorHeight:h}=data
  function zone(edge,floorId,flat,entranceId){
    const {from,to,constant,axis,side}=edge
    const mesh=new Mesh(geometry,surface)
    const mid=(from+to)/2,y=(floorId-.5)*h
    if(axis==='x')mesh.position.set(mid,y,constant)
    else mesh.position.set(constant,y,mid)
    mesh.rotation.y={south:0,north:Math.PI,east:Math.PI/2,west:-Math.PI/2}[side]
    mesh.scale.set(to-from,h,1)
    mesh.updateMatrixWorld()
    const normal=new Vector3(0,0,1).transformDirection(mesh.matrixWorld)
    const vertices=[0,1,2,3].map(i=>new Vector3().fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld))
    mesh.userData={unitId:flat?.unitId??null,entranceId,floorId,side,normal,vertices,plane:normal.dot(mesh.position)}
    meshes.push(mesh)
    return mesh
  }
  for(const flat of data.apartments){
    const sides=exteriorEdges(layout,flat.slotId).map(e=>zone(e,flat.floorId,flat,flat.entranceId))
    byUnit.set(flat.unitId,sides)
  }
  const portals=[]
  for(const {entranceId,portal:[from,to]} of layout.entrances){
    for(let f=1;f<=data.floors;f++){
      const pane=zone({from,to,constant:layout.halfDepth,axis:'x',side:'south'},f,null,entranceId)
      if(f===1)portals.push(pane)
    }
  }
  function pick(ray,entrance=0){
    const hit=ray.intersectObjects(meshes,false)[0]?.object.userData
    if(!hit||(!hit.unitId&&hit.floorId!==1))return null
    if(entrance && hit.unitId && hit.entranceId!==entrance)return null
    return hit
  }
  return {meshes,byUnit,portals,pick,dispose(){geometry.dispose();surface.dispose()}}
}
