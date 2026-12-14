import {PerspectiveCamera,MathUtils} from 'three'
import {move,roomAt,route,blocked} from './plan.js'
const {clamp,lerp}=MathUtils
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function control({plan,renderer,canvas,stick,gl,setCurrent,message,signal,fail}){
  const camera=new PerspectiveCamera(60,1,.035,300)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const down=new Set(),joy={x:0,z:0}
  const p={...plan.points.lounge}
  let raf=0,last=0,flight,look,thumb,timer,room=''
  const on=(target,name,fn)=>target.addEventListener(name,fn,{signal})
  const focus=()=>canvas.focus({preventScroll:true})
  function request(){if(!raf&&!signal.aborted)raf=requestAnimationFrame(tick)}
  function paint(active){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    camera.aspect=w/h;camera.fov=clamp(73-12*(camera.aspect-.46),49,76)
    camera.updateProjectionMatrix()
    camera.position.set(p.x,plan.eye,p.z)
    camera.rotation.set(p.pitch,-p.yaw,0,'YXZ');camera.updateMatrixWorld()
    const budget=gl?(active?1120000:2240000):(active?245000:1860000)
    const scale=Math.min(gl?Math.min(1.8,devicePixelRatio):1.5,Math.sqrt(budget/w/h))
    renderer.render(camera,Math.ceil(w*scale),Math.ceil(h*scale))
    const name=roomAt(plan,p)
    if(room!==name){room=name;setCurrent(name)}
  }
  function resetStick(){
    thumb=null;joy.x=joy.z=0;stick.firstChild.style.transform=''
  }
  function cancel(){
    flight=null;down.clear();resetStick();clearTimeout(timer);message('')
  }
  function go(id){
    cancel()
    const dest=plan.points[id]
    const path=route(plan,{...p},dest)
    if(!path.length)return
    const angle=Math.atan2(Math.sin(dest.yaw-p.yaw),Math.cos(dest.yaw-p.yaw))
    const lengths=path.map((q,i)=>i?distance(q,path[i-1]):0)
    const total=lengths.reduce((a,b)=>a+b,0)
    if(reduce.matches)Object.assign(p,dest)
    else flight={origin:{...p},dest,angle,path,lengths,total,time:performance.now(),duration:clamp(total*445,510,3550)}
    focus();request()
  }
  function tick(time){
    raf=0
    let dt=Math.min(.1,Math.max(.001,(time-last)*.001));last=time
    if(flight){
      const {total,time:start,duration,origin,dest,angle,path,lengths}=flight
      const u=clamp((time-start)/duration,0,1),s=u*u*(3-2*u)
      let remain=total*s,i=1
      while(i<path.length-1&&remain>lengths[i]){remain-=lengths[i];i++}
      const f=clamp(remain/(lengths[i]||1),0,1)
      const x=lerp(path[i-1].x,path[i].x,f),z=lerp(path[i-1].z,path[i].z,f)
      if(!blocked(plan,x,z)){p.x=x;p.z=z}else flight=null
      p.yaw=origin.yaw+angle*s;p.pitch=lerp(origin.pitch,dest.pitch,s)
      if(u>=1){Object.assign(p,dest);flight=null}
    }
    const held=(a,b)=>Number(down.has(a)||down.has(b))
    const sx=joy.x+held('d','arrowright')-held('a','arrowleft')
    const sz=joy.z+held('s','arrowdown')-held('w','arrowup')
    if(sx||sz){
      const step=dt*1.85/Math.max(Math.hypot(sx,sz),1)
      const a=Math.cos(p.yaw),b=Math.sin(p.yaw)
      const reason=move(plan,p,(sx*a-sz*b)*step,(sz*a+sx*b)*step)
      if(reason){
        message(reason==='Chegara'?'Harakat chegarasi':reason+' · Chegara')
        clearTimeout(timer);timer=setTimeout(()=>message(''),1150)
      }
    }
    const active=!!(flight||down.size||thumb!=null)
    try{paint(active||!!look)}catch(err){fail(err);return}
    if(active)request()
  }
  on(window,'keydown',e=>{
    const key=e.key.toLowerCase()
    if(e.metaKey||e.altKey||e.ctrlKey||!['arrowup','arrowdown','arrowleft','arrowright','w','s','d','a'].includes(key))return
    e.preventDefault();flight=null;down.add(key);request()
  })
  on(window,'keyup',e=>{down.delete(e.key.toLowerCase());request()})
  on(window,'blur',()=>{cancel();look=null;request()})
  on(canvas,'pointerdown',e=>{
    if(look||e.button!==0)return
    flight=null;canvas.setPointerCapture(e.pointerId)
    look={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:p.yaw,pitch:p.pitch}
  })
  on(canvas,'pointermove',e=>{
    if(look?.id!==e.pointerId)return
    const sens=clamp(3.1/canvas.clientWidth,.0036,.008)
    p.yaw=look.yaw-(e.clientX-look.x)*sens
    p.pitch=clamp(look.pitch+(e.clientY-look.y)*sens,-1.34,1.25)
    request()
  })
  function stickMove(e){
    if(thumb!==e.pointerId)return
    const b=stick.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2
    const m=Math.max(26,Math.hypot(x,y))
    joy.x=x/m;joy.z=y/m
    stick.firstChild.style.transform='translate('+joy.x*23+'px,'+joy.z*23+'px)'
    request()
  }
  on(stick,'pointerdown',e=>{
    flight=null;thumb=e.pointerId;stick.setPointerCapture(thumb);stickMove(e)
  })
  on(stick,'pointermove',stickMove)
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    on(canvas,event,e=>{if(look?.id===e.pointerId){look=null;request()}})
    on(stick,event,e=>{if(thumb===e.pointerId){resetStick();request()}})
  }
  const ro=new ResizeObserver(request)
  ro.observe(canvas.parentElement)
  request()
  return {go,destroy(){clearTimeout(timer);cancelAnimationFrame(raf);ro.disconnect()}}
}
