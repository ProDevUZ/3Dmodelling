import {PerspectiveCamera,Raycaster,Vector2,MathUtils} from 'three'
import {buildResidence} from './architecture.js'
import {createRenderer} from './renderer.js'
import {cameraBearing} from './facades.js'
const {clamp,lerp}=MathUtils
const TAU=Math.PI*2
export function mountViewer(canvas,pin,doors,data,onPick,onFlight,onFailure){
  const ctx=canvas.getContext('2d')
  const model=buildResidence(data)
  const draw=createRenderer(ctx,model,data)
  const camera=new PerspectiveCamera(30,1,.1,440)
  const ray=new Raycaster(),mouse=new Vector2()
  const initial={az:.56,pitch:-.083,dist:81,target:data.floors*data.floorHeight*.503}
  let view={...initial},unit=null,entry=0
  let width=0,height=0,ratio=1,stillRatio=1,flight=null,motion=null,hover=0,raf=0,disposed=false
  const pointers=new Map()
  let drag=null,pinch=null
  const controller=new AbortController()
  function listen(type,fn,extras={}){
    canvas.addEventListener(type,fn,{...extras,signal:controller.signal})
  }
  function stop(){
    if(flight){onFlight(false);flight=null}
    request()
    motion=null
  }
  function request(){
    if(!raf&&!disposed)raf=requestAnimationFrame(frame)
  }
  function tween(goal,duration=760){
    stop()
    hover=0
    motion={from:{...view},to:goal,start:performance.now(),duration}
    request()
  }
  function closest(az){
    return az+TAU*Math.round((view.az-az)/TAU)
  }
  function select(flat,entrance,animate=true){
    unit=flat
    entry=entrance
    const az=flat?cameraBearing(data.layout,flat):entrance?(entrance===1?-.13:.13):initial.az
    const next=flat?{
      az:closest(az),pitch:flat.floorId===1?.056:0,dist:65,
      target:(flat.floorId-.5)*data.floorHeight+1.35
    }:entrance?{az:closest(az),pitch:.025,dist:77,target:11.85}:{...initial,az:closest(az)}
    if(animate)tween(next,Math.abs(view.az-next.az)>1.7?1040:770)
    else{stop();view=next;request()}
  }
  function zoom(factor){
    const start=motion?.to||view
    tween({...view,dist:clamp(start.dist/factor,32,115)},240)
  }
  function toggleFlight(){
    if(flight){stop();return}
    stop();hover=0
    flight={started:performance.now(),from:{...view}}
    onFlight(true)
    request()
  }
  function reset(){
    const offset=Math.round((view.az-initial.az)/TAU)
    tween({...initial,az:initial.az+offset*TAU},850)
  }
  function frame(time){
    raf=0
    if(disposed||!width||!height)return
    if(flight){
      const t=Math.max(0,(time-flight.started)*.001),mix=MathUtils.smootherstep(t,0,1.8)
      view.az=flight.from.az+.203*(t-.44*(1-Math.exp(-t/.44)))
      view.pitch=lerp(flight.from.pitch,.104-.211*Math.cos(t*.38+.46),mix)
      view.target=lerp(flight.from.target,initial.target,mix)
      view.dist=lerp(flight.from.dist,83-2*Math.sin(.37*t),mix)
    }
    if(motion){
      const mix=MathUtils.smootherstep(time,motion.start,motion.start+motion.duration)
      for(const key of Object.keys(view))view[key]=lerp(motion.from[key],motion.to[key],mix)
      if(mix>=1)motion=null
    }
    const {az,pitch,dist,target}=view
    const radius=dist*Math.cos(pitch)
    camera.position.set(Math.sin(az)*radius,Math.max(2.4,target+Math.sin(pitch)*dist),Math.cos(az)*radius)
    camera.lookAt(0,target,0)
    camera.updateMatrixWorld()
    canvas.parentElement.classList.toggle('closeView',dist<75||pitch>.2)
    // Limit the pixel budget while in motion, then restore native detail.
    const active=flight||motion||drag?.moved||pinch
    const nextRatio=active?Math.min(stillRatio,Math.sqrt(415000/(width*height))):stillRatio
    if(ratio!==nextRatio){
      ratio=nextRatio
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
    }
    try{
      ctx.setTransform(ratio,0,0,ratio,0,0)
      const {anchor,doors:projections}=draw(camera,width,height,view,unit,hover)
      const ok=anchor&&anchor.y>42&&anchor.y<height-10&&anchor.x>0&&anchor.x<width
      pin.style.visibility=ok?'visible':'hidden'
      if(ok){
        const limit=Math.min(width/2, width<600?77:95)
        const x=clamp(anchor.x,limit,width-limit)
        pin.style.setProperty('--gap',clamp(anchor.y-73,16,width<600?44:68)+'px')
        pin.style.setProperty('--correction',(x-anchor.x)+'px')
        pin.style.transform='translate('+anchor.x+'px,'+anchor.y+'px) translate(-50%,-100%)'
      }
      // Keep separate tap targets even when both portals project to a few
      // pixels. Pull the labels closer to the doors above the flight button.
      const small=width<600
      const controls=small?82:112
      const offset=small?14:17
      const lift=small?30:39
      projections.forEach((p,i)=>{
        const el=doors[i]
        if(!el)return
        const x=p?.x+(i?offset:-offset)
        const space=p&&(x<(small?195:264)?height-controls:height-22)-p.y
        const visible=p&&x>22&&x<width-22&&p.y>70&&p.y<height-50&&space>=-4&&
          !(x>width-102&&p.y>height-232)&&
          unit?.floorId!==1&&camera.position.z>data.layout.halfDepth+3
        el.style.visibility=visible?'visible':'hidden'
        if(!visible)return
        const dy=Math.min(lift,space)
        const angle=Math.atan2(i?offset:-offset,dy)
        el.style.setProperty('--stem',Math.hypot(offset,dy)+'px')
        el.style.setProperty('--angle',angle+'rad')
        el.style.transform='translate('+x+'px,'+(p.y+dy)+'px) translate(-50%,-50%)'
      })
    }catch(error){console.error(error);onFailure();return}
    if(motion||flight)request()
  }
  function resize(){
    const rect=canvas.getBoundingClientRect()
    width=rect.width;height=rect.height
    if(!width||!height)return
    ratio=stillRatio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(3200000/(width*height)))
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
    camera.aspect=width/height
    camera.fov=MathUtils.radToDeg(2*Math.atan(height/(2*Math.min(1.975*height,1.96*width))))
    camera.updateProjectionMatrix()
    request()
  }
  function hit(e){
    const rect=canvas.getBoundingClientRect()
    mouse.set(2*(e.clientX-rect.left)/width-1,1-2*(e.clientY-rect.top)/height)
    ray.setFromCamera(mouse,camera)
    return model.zones.pick(ray,entry)
  }
  function setHover(n){
    if(n===hover)return
    hover=n;canvas.style.cursor=n?'pointer':'';request()
  }
  const separation=()=>{
    const [a,b]=Array.from(pointers.values())
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  listen('pointerdown',e=>{
    if(e.button!==0)return
    stop();setHover(0)
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(pointers.size===1)drag={x:e.clientX,y:e.clientY,from:{...view},moved:false,hit:hit(e)}
    else {drag=null;pinch={span:separation(),dist:view.dist}}
  })
  listen('pointermove',e=>{
    if(!pointers.has(e.pointerId)){
      if(e.pointerType==='mouse'&&!flight&&!motion)setHover(hit(e)?.unitId||0)
      return
    }
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(pointers.size>=2&&pinch){
      view.dist=clamp(pinch.dist*pinch.span/separation(),32,115);request();return
    }
    if(!drag)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(Math.hypot(dx,dy)>5)drag.moved=true
    if(!drag.moved)return
    view.az=drag.from.az-dx*3.8/width
    view.pitch=clamp(drag.from.pitch+dy*1.4/height,Math.max(-.33,Math.asin((2.4-view.target)/view.dist)),.68)
    request()
  })
  function release(e){
    if(!pointers.has(e.pointerId))return
    pointers.delete(e.pointerId)
    if(e.type==='pointerup'&&drag&&!drag.moved&&drag.hit&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<=5){
      onPick(drag.hit)
    }
    drag=null
    if(pointers.size<2)pinch=null
    request()
  }
  listen('pointerup',release);listen('pointercancel',release);listen('lostpointercapture',release)
  listen('pointerleave',()=>setHover(0))
  listen('wheel',e=>{
    e.preventDefault()
    const delta=clamp(e.deltaY*(e.deltaMode===1?16:1),-150,150)
    zoom(Math.exp(-delta*.0016))
  },{passive:false})
  listen('keydown',e=>{
    if(e.key>='1'&&e.key<='8'&&e.key.length===1)onPick({floorId:+e.key})
    else if(e.key==='Home')reset()
    else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?1/1.18:1.18)
    else if(e.key.startsWith('Arrow')){
      stop()
      if(e.key==='ArrowRight'||e.key==='ArrowLeft')view.az+=e.key==='ArrowLeft'?-.12:.12
      else view.pitch=clamp(view.pitch+(e.key==='ArrowUp'?.04:-.04),-.2,.68)
      request()
    }else return
    e.preventDefault()
  })
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
  function destroy(){
    disposed=true;controller.abort();observer.disconnect()
    cancelAnimationFrame(raf);model.dispose()
  }
  return {destroy,toggleFlight,reset,select,stop,zoom}
}
