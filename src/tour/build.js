import {BoxGeometry, CylinderGeometry, SphereGeometry, BufferGeometry, Float32BufferAttribute, Vector3, Quaternion} from 'three'
export function random(seed) {
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function kit(out) {
  function put(geo,mat,x,y,z,rot) {
    if(rot){geo.rotateX(rot[0]);geo.rotateY(rot[1]);geo.rotateZ(rot[2])}
    geo.translate(x,y,z)
    const spec=typeof mat==='string'?{color:mat}:mat
    out.push({geo,spec})
    return geo
  }
  const box=(x,y,z,w,h,d,m,rot,step=0)=>{
    const seg=a=>step?Math.ceil(a/step):1
    return put(new BoxGeometry(w,h,d,seg(w),seg(h),seg(d)),m,x,y,z,rot)
  }
  function ball(x,y,z,w,h,d,m,rot,n=12){
    return put(new SphereGeometry(1,n,Math.ceil(.64*n)).scale(w,h,d),m,x,y,z,rot)
  }
  function rod(a,b,r,m,t=r,n=9){
    const p=new Vector3(...a),dir=new Vector3(...b).sub(p)
    const g=new CylinderGeometry(t,r,dir.length(),n)
    p.addScaledVector(dir,.5)
    g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),dir.normalize()))
    return put(g,m,p.x,p.y,p.z)
  }
  function round(x,y,z,w,h,d,r,m,rot,bulge=0){
    // Shape soft bevels by projecting a grid onto a rounded cuboid.
    const g=new BoxGeometry(w,h,d,12,10,12),p=g.attributes.position,n=g.attributes.normal
    const inner=[w/2-r,h/2-r,d/2-r]
    const tmp=new Vector3(),a=new Vector3(),dir=new Vector3()
    for(let i=0;i<p.count;i++){
      tmp.fromBufferAttribute(p,i)
      a.set(...tmp.toArray().map((v,j)=>Math.min(inner[j],Math.max(-inner[j],v))))
      dir.subVectors(tmp,a).normalize()
      a.addScaledVector(dir,r)
      if(bulge){
        const u=2*a.x/w,v=2*a.y/h,l=2*a.z/d
        a.x+=bulge*u*(1-v*v)*(1-l*l)
        a.y+=bulge*v*(1-u*u)*(1-l*l)
        a.z+=bulge*l*(1-v*v)*(1-u*u)
      }
      p.setXYZ(i,a.x,a.y,a.z);n.setXYZ(i,dir.x,dir.y,dir.z)
    }
    if(bulge)g.computeVertexNormals()
    return put(g,m,x,y,z,rot)
  }
  function surface(nx,ny,fn,mat,flip=false){
    const p=[],uv=[],idx=[]
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const k=p.length/3
      p.push(...fn(i/nx,j/ny));uv.push(i/nx,j/ny)
      if(i<nx&&j<ny)idx.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1)
    }
    if(flip)idx.reverse()
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    return put(g,mat,0,0,0)
  }
  return {box,ball,rod,round,surface,put}
}
