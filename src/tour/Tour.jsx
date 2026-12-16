import React,{useRef,useState,useEffect,useMemo} from 'react'
import {ArrowLeft,X,Armchair,DoorOpen,Fence,Move,Mouse,Hand,Sun,Sunset,Moon,Play,Pause,Columns2,ChevronsLeftRight,Maximize2,Minimize2} from 'lucide-react'
import {tourPlan} from './plan.js'
import {createScene} from './scene.js'
import {lighting,haze} from './studio.js'
import {control} from './control.js'
import './tour.css'

const rooms=[['entrance','Dahliz',DoorOpen],['lounge','Mehmonxona',Armchair],['balcony','Balkon',Fence]]
const moods=[['Kunduz',Sun],['Shom',Sunset],['Tun',Moon]]
function MapInset({plan:p,marker}){
  return <svg viewBox={[-.72,p.stop-.7,p.x2+1.4,p.Z-p.stop+1.4].join(' ')} className="roomMap" aria-label="Sayohat hududidagi joyingiz" role="img">
    <path fill="#fff9eb20" stroke="#f7f1df" strokeWidth=".085" d={`M0 ${p.stop}H${p.W}V${p.D}H${p.x2}V${p.Z}H${p.x1}V${p.D}H0Z`}/>
    <path stroke="#fff8e7" strokeWidth=".104" d={`M0 0H${p.A}M${p.E} 0H${p.W}M${p.R} ${p.D}H${p.W}`}/>
    {p.blocks.filter(a=>['Divan','Stol','TV tumba','Javon'].includes(a[4])).map(([l,n,r,s],i)=><rect x={l} y={n} width={r-l} height={s-n} fill="#fff7dd6b" rx=".11" key={i}/>)}
    <g ref={marker}><path fill="#ffc787a3" d="M0 0 -1.03 -1.5 Q0 -2.2 1.03 -1.5Z"/><circle r=".264" fill="#ffb264" stroke="white" strokeWidth=".095"/></g>
  </svg>
}

export default function Tour({data,flat,back,surface,close}){
  const host=useRef(null),stick=useRef(null),api=useRef(null),overlay=useRef(null),marker=useRef(null)
  const plan=useMemo(()=>tourPlan(data),[data])
  const [current,setCurrent]=useState(''),[status,message]=useState('')
  const [mood,setMood]=useState(0),[playing,setFilm]=useState(false),[compare,setCompare]=useState(false)
  const [clean,setClean]=useState(false)
  const [split,setSplit]=useState(50)
  const view=useRef({mood:0,compare:false,clean:false})
  function settings(m,c){
    if(c!==view.current.compare)api.current?.lock(c)
    view.current.mood=m;view.current.compare=c
    setMood(m);setCompare(c)
    api.current?.request()
  }
  function focusMode(on){
    view.current.clean=on;setClean(on)
    surface.canvas.focus({preventScroll:true})
  }
  useEffect(()=>{
    const {canvas,gl}=surface,controller=new AbortController(),signal=controller.signal
    const viewport=host.current
    viewport.append(canvas)
    canvas.tabIndex=0
    canvas.setAttribute('aria-label','3D sayohat. Surib qarang, WASD yoki strelkalar bilan yuring.')
    const mobile=viewport.clientWidth<=760
    let scene,renderer
    function fail(err){
      if(signal.aborted)return
      console.warn(err)
      close('3D tasvirni ochib bo‘lmadi. 2D plan saqlandi.')
    }
    canvas.addEventListener('webglcontextlost',fail,{signal})
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape'){
        const {mood,compare,clean}=view.current
        if(compare)settings(mood,false)
        else if(clean)focusMode(false)
        else close()
      }
    },{signal})
    async function start(){
      const engine=gl?await import('./gl.js'):await import('./cpu.js')
      if(signal.aborted)return
      scene=await createScene(plan,data,mobile,signal,!gl)
      if(signal.aborted){scene.forEach(b=>b.geo.dispose());return}
      renderer=gl?engine.gpu(canvas,gl,scene):engine.software(canvas,scene)
      let visible=0,pair=false
      function expose(k) {
        if(k===visible)return
        lighting(scene,k);renderer.refresh(haze[k],k);visible=k
      }
      // Two draws at a locked camera, then move only the CSS clip. No second
      // WebGL context, animation loop or image downloads while comparing.
      function render(camera,w,h){
        const {mood,compare}=view.current,layer=overlay.current
        if(compare){
          if(pair&&layer.width===w&&layer.height===h)return
          layer.width=w;layer.height=h
          expose(0);renderer.render(camera,w,h)
          layer.getContext('2d',{alpha:false}).drawImage(canvas,0,0)
          expose(2);pair=true
        }else{
          if(pair){layer.width=layer.height=1;pair=false}
          expose(mood)
        }
        renderer.render(camera,w,h)
      }
      const onPose=p=>marker.current?.setAttribute('transform',`translate(${p.x} ${p.z}) rotate(${p.yaw*180/Math.PI})`)
      api.current=control({plan,renderer:{render},canvas,stick:stick.current,gl,signal,setCurrent,message,fail,onPose,onFilm:setFilm})
      canvas.focus({preventScroll:true})
    }
    start().catch(fail)
    return ()=>{
      controller.abort();api.current?.destroy();renderer?.dispose()
      scene?.forEach(b=>b.geo.dispose());canvas.remove()
    }
  },[])
  return <div className={'tour'+(compare?' comparing':'')+(clean?' minimal':'')} role="region" aria-label="Xonadon ichida" style={{'--slice':split+'%'}}>
    <div className="tourGraphics" ref={host}/>
    <canvas className="dayLayer" ref={overlay} aria-hidden="true" hidden={!compare}/>
    {compare&&<div className="comparison">
      <div className="divider"><ChevronsLeftRight/></div>
      <input type="range" aria-label="Kunduz va tun chegarasi" min="0" max="100" value={split} onChange={e=>setSplit(+e.target.value)}/>
      <span><Sun size={17}/>Kunduz</span><span><Moon size={17}/>Tun</span>
    </div>}
    <div className="tourTop">
      <a className="backTour" href={back}><ArrowLeft size={18}/>Binoga qaytish</a>
      <div className="tourTag">№{flat.number} <span>·</span> {flat.floorId}-qavat <small>Namuna</small></div>
      <button className="square" aria-label="Planga qaytish" title="Planga qaytish" onClick={()=>close()}><X size={20}/></button>
    </div>
    <div className="mood">
      {!compare&&<div className="lightBar" role="group" aria-label="Yorug‘lik">
        {moods.map(([label,Icon],i)=><button key={i} disabled={!current} aria-pressed={mood===i} onClick={()=>settings(i,false)}><Icon size={17}/>{label}</button>)}
      </div>}
      <button className="compare" disabled={!current} aria-pressed={compare} onClick={()=>settings(mood,!compare)}>
        {compare?<><X size={18}/>Sayrga qaytish</>:<><Columns2 size={17}/>Solishtirish</>}
      </button>
    </div>
    {!current&&<div className="tourWait" role="status"><i/>Xonadon tayyorlanmoqda…</div>}
    <div className="tourUi">
      <div className="orientation">
        <MapInset plan={plan} marker={marker}/>
        <div className="tourGuide"><b>{current}</b><span>WASD · <Mouse size={15}/> Surib qarang</span></div>
      </div>
      <div role="group" aria-label="Yurish" className="tourStick" ref={stick}><span><Move size={20}/></span></div>
      <div className="tourNav" role="group" aria-label="Xona tanlash">
        {rooms.map(([id,label,Icon])=><button disabled={!current} key={id} aria-pressed={current===label} onClick={()=>api.current?.go(id)}>
          <Icon size={18}/>{label}
        </button>)}
      </div>
      <button className="film" disabled={!current} aria-pressed={playing} onClick={()=>api.current?.film()}>
        {playing?<><Pause size={16} fill="currentColor"/>To‘xtatish</>:<><Play size={16} fill="currentColor"/>Avtosayr</>}
      </button>
      <button className="square clean" disabled={!current} onClick={()=>focusMode(!clean)} title={clean?'Boshqaruvni ko‘rsatish':'Boshqaruvni yashirish'} aria-label={clean?'Boshqaruvni ko‘rsatish':'Boshqaruvni yashirish'}>{clean?<Minimize2 size={18}/>:<Maximize2 size={18}/>}</button>
      <div className="tourTouch"><Hand size={15}/>Surib qarang</div>
    </div>
    <div role="status" className="barrier">{status}</div>
  </div>
}
