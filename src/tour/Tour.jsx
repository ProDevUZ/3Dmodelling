import React,{useRef,useState,useEffect} from 'react'
import {ArrowLeft,X,Armchair,DoorOpen,Fence,RotateCcw,Move,Mouse,Hand} from 'lucide-react'
import {tourPlan} from './plan.js'
import {createScene} from './scene.js'
import {control} from './control.js'
import './tour.css'

const rooms=[['entrance','Dahliz',DoorOpen],['lounge','Mehmonxona',Armchair],['balcony','Balkon',Fence]]
export default function Tour({data,flat,back,surface,close}){
  const host=useRef(null),stick=useRef(null),api=useRef(null)
  const [current,setCurrent]=useState(''),[status,message]=useState('')
  useEffect(()=>{
    const {canvas,gl}=surface,controller=new AbortController(),signal=controller.signal
    const viewport=host.current
    viewport.append(canvas)
    canvas.tabIndex=0
    canvas.setAttribute('aria-label','3D sayohat. Surib qarang, WASD yoki strelkalar bilan yuring.')
    const plan=tourPlan(data)
    const mobile=viewport.clientWidth<=760
    let scene,renderer
    function fail(err){
      if(signal.aborted)return
      console.warn(err)
      close('3D tasvirni ochib bo‘lmadi. 2D plan saqlandi.')
    }
    canvas.addEventListener('webglcontextlost',fail,{signal})
    window.addEventListener('keydown',e=>{if(e.key==='Escape')close()},{signal})
    async function start(){
      const engine=gl?await import('./gl.js'):await import('./cpu.js')
      if(signal.aborted)return
      scene=await createScene(plan,data,mobile,signal,!gl)
      if(signal.aborted){scene.forEach(b=>b.geo.dispose());return}
      renderer=gl?engine.gpu(canvas,gl,scene):engine.software(canvas,scene)
      api.current=control({plan,renderer,canvas,stick:stick.current,gl,signal,setCurrent,message,fail})
      canvas.focus({preventScroll:true})
    }
    start().catch(fail)
    return ()=>{
      controller.abort();api.current?.destroy();renderer?.dispose()
      scene?.forEach(b=>b.geo.dispose());canvas.remove()
    }
  },[])
  return <div className="tour" role="region" aria-label="Xonadon ichida">
    <div className="tourGraphics" ref={host}/>
    <div className="tourTop">
      <a className="backTour" href={back}><ArrowLeft size={19}/>Binoga qaytish</a>
      <div className="tourTag">№{flat.number} <span>·</span> {flat.floorId}-qavat <small>Namuna</small></div>
      <button className="square" aria-label="Planga qaytish" title="Planga qaytish" onClick={()=>close()}><X size={21}/></button>
    </div>
    {!current&&<div className="tourWait" role="status"><i/>Xonadon tayyorlanmoqda…</div>}
    <div className="tourUi">
      <div className="tourGuide"><Move size={17}/> WASD / strelkalar <i/><Mouse size={17}/> Surib qarang</div>
      <div role="group" aria-label="Yurish" className="tourStick" ref={stick}><span><Move size={20}/></span></div>
      <div className="tourNav" role="group" aria-label="Xona tanlash">
        {rooms.map(([id,label,Icon])=><button disabled={!current} key={id} aria-pressed={current===label} onClick={()=>api.current?.go(id)}>
          <Icon size={18}/>{label}
        </button>)}
      </div>
      <button className="square centerTour" aria-label="Ko‘rinishni tiklash" title="Ko‘rinishni tiklash" onClick={()=>api.current?.go('lounge')}><RotateCcw size={19}/></button>
      <div className="tourTouch"><Hand size={15}/> Surib qarang</div>
    </div>
    <div role="status" className="barrier">{status}</div>
  </div>
}
