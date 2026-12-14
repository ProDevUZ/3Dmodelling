import {Matrix4,Vector3} from 'three'
import {gradient} from './textures.js'
import {garden} from './garden.js'

// A camera-space renderer for axis-aligned architecture. Works in browsers
// with WebGL disabled. Draw the floor stack from its two ends toward the eye,
// then each exposed facade from the inner wall out to the glass balustrade.
function path(ctx,a,b,c,d){
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)
  if(d)ctx.lineTo(d.x,d.y)
  ctx.lineTo(c.x,c.y);ctx.closePath()
}
function texturedTriangle(ctx,tex,p,q,r,sx,sy,sw,sh){
  ctx.save()
  path(ctx,p,q,r)
  ctx.clip()
  const a=(q.x-p.x)/sw,b=(q.y-p.y)/sw,c=(r.x-p.x)/sh,d=(r.y-p.y)/sh
  ctx.transform(a,b,c,d,p.x-a*sx-c*sy,p.y-b*sx-d*sy)
  ctx.drawImage(tex,0,0)
  ctx.restore()
}
function mix(a,b,t){
  const w=t*a.z/((1-t)*b.z+t*a.z)
  return {x:a.x+(b.x-a.x)*w,y:a.y+(b.y-a.y)*w}
}
function coat(ctx,tex,a,b,c,d){
  // Long walls are tessellated to preserve perspective across the glass.
  const divisions=tex.width>500?Math.max(2,Math.ceil(Math.abs(b.x-a.x)/88)):1
  const dx=tex.width/divisions,dy=tex.height
  let p=a,q=c
  for(let j=1;j<=divisions;j++){
    const k=j/divisions,end=mix(a,b,k),bottom=mix(c,d,k)
    texturedTriangle(ctx,tex,p,end,q,(j-1)*dx,0,dx,dy)
    texturedTriangle(ctx,tex,bottom,q,end,j*dx,dy,-dx,-dy)
    p=end;q=bottom
  }
}
export function createRenderer(ctx,model,data){
  const park=garden()
  const vp=new Matrix4(),v=new Vector3()
  let width,height,camera,focal,density
  const point=(x,y,z)=>{
    const m=vp.elements
    const depth=m[3]*x+m[7]*y+m[11]*z+m[15]
    return {x:width*.5*(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/depth),
      y:height*.5*(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/depth),z:depth}
  }
  const depth=(x,y,z)=>{const m=vp.elements;return m[3]*x+m[7]*y+m[11]*z+m[15]}
  const projectVertex=p=>point(p.x,p.y,p.z)
  const exposed=face=>face.normal.dot(camera.position)>face.plane+.0001
  function meshBox(mesh){
    for(const face of mesh.userData.faces){
      if(!exposed(face))continue
      const [a,b,c,d]=face.vertices.map(projectVertex), material=face.fill
      if(Math.max(a.x,b.x,c.x,d.x)<0||Math.min(a.x,b.x,c.x,d.x)>width||
        Math.max(a.y,b.y,c.y,d.y)<0||Math.min(a.y,b.y,c.y,d.y)>height)continue
      path(ctx,a,b,c,d)
      if(typeof material==='string'){
        if(material==='glass'||material==='glassShade'){
          ctx.fillStyle=material==='glass'?gradient(ctx,a.x,a.y,c.x,c.y,'#cde4f14d','#6586965b','#253b47a1'):
            gradient(ctx,a.x,a.y,c.x,c.y,'#b0d0e450','#5e829273','#182f45b2')
          ctx.fill()
        }else{
          ctx.fillStyle=material
          ctx.fill()
          if(material.length===7&&Math.abs(a.x-b.x)>2){
            ctx.lineWidth=.45;ctx.strokeStyle=material;ctx.stroke()
          }
        }
      }else{
        ctx.fillStyle=material.width>500?'#45484a':'#aba394';ctx.fill()
        coat(ctx,material,a,b,c,d)
      }
    }
  }
  function group(group,reverse=false){
    for(const child of reverse?[...group.children].reverse():group.children){
      if(child.isMesh)meshBox(child)
      if(child.isSprite){
        v.setFromMatrixPosition(child.matrixWorld)
        const p=projectVertex(v),w=child.scale.x*focal/p.z,h=child.scale.y*focal/p.z
        const img=child.userData.image
        ctx.drawImage(w*density<66?img.small:img,p.x-w*.5,p.y-h*.5,w,h)
      }
    }
  }
  function story(f){
    const level=model.floors[f],above=camera.position.y>f*data.floorHeight+.28
    if(above)group(level.slab)
    meshBox(level.wall)
    const sides=level.facades.filter(({face,depth})=>{
      const m=face.matrixWorld.elements
      return camera.position.x*m[8]+camera.position.z*m[10]>depth-1.55
    })
    for(const side of sides){
      // Adjacent vertical fins overlap in perspective. Paint the furthest first.
      const m=side.face.matrixWorld.elements
      const localX=camera.position.x*m[0]+camera.position.z*m[2]
      side.columns.children.sort((a,b)=>Math.abs(b.position.x-localX)-Math.abs(a.position.x-localX))
      group(side.columns)
      group(side.pots)
      group(side.rails)
    }
    if(!above)group(level.slab,true)
  }
  function highlight(id,hover=false){
    const anchors=[]
    for(const pane of model.zones.byUnit.get(id)||[]){
      const face=pane.userData
      if(!exposed(face))continue
      const [a,b,c,d]=face.vertices.map(projectVertex)
      path(ctx,a,b,c,d)
      ctx.fillStyle=hover?'#b2ffea62':gradient(ctx,a.x,a.y,c.x,c.y,'#00ecb579','#00bc9185','#008664ab')
      ctx.fill()
      ctx.save()
      ctx.lineJoin='round'
      ctx.strokeStyle=hover?'#ecfff8':'#04c997'
      ctx.lineWidth=hover?1.5:4
      ctx.stroke()
      if(!hover){
        ctx.strokeStyle='#edfff9'
        ctx.lineWidth=1.6
        ctx.stroke()
      }
      ctx.restore()
      const mid=projectVertex(pane.position)
      anchors.push({...mid,span:Math.abs(a.x-b.x),side:face.side})
    }
    return anchors.sort((a,b)=>b.span-a.span)[0]
  }
  return function render(inCamera,w,h,view,flat,hover){
    density=ctx.getTransform().a
    camera=inCamera;width=w;height=h;focal=height*camera.projectionMatrix.elements[5]*.5
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    park.backdrop(ctx,camera,w,h,{depth,point,focal,distance:view.dist},view.az,Math.atan2(camera.position.y-view.target,Math.cos(view.pitch)*view.dist))
    group(model.base)
    const n=model.floors.length
    const k=Math.min(n,Math.max(0,Math.floor(camera.position.y/data.floorHeight)))
    if(k!==n)group(model.roof,true)
    for(let i=0;i<k;i++)story(i)
    for(let i=n-1;i>=k;i--)story(i)
    if(k===n)group(model.roof)
    park.front(ctx)
    // Always render the exact face used for picking, including its return
    // around the corner. A hidden face must never bleed through a building.
    if(hover&&!flat)highlight(hover,true)
    const anchor=flat?highlight(flat.unitId):null
    const doors=model.zones.portals.map(pane=>exposed(pane.userData)
      ? projectVertex(pane.position) : null)
    return {anchor,doors}
  }
}
