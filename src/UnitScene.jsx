import React,{useMemo,useRef,useState} from 'react'
import {ArrowLeft,Box,Armchair,ArrowUpRight,Compass,Footprints,Layers,RotateCcw,RotateCw} from 'lucide-react'
import {areaText,formatPrice,buildingHref} from './inventory'
import {positionName} from './facades.js'
import Plan from './Plan'
import './atelier.css'

const roomColors=['#ded0bd','#e6d6bd','#d7c5ad','#c9d7d5','#d4cbbe','#bfd2c1']
const initial=.49
const shape=(x,y,z,w,d,h,top,side,edge,layer=2)=>({x,y,z,w,d,h,top,side,edge,layer})
function faces(b){
  const {x,y,z,w,d,h,top,side,edge}=b
  const a=[x,y,z],c=[x+w,y,z],e=[x+w,y,z+d],g=[x,y,z+d]
  const A=[x,y+h,z],C=[x+w,y+h,z],E=[x+w,y+h,z+d],G=[x,y+h,z+d]
  return [[A,C,E,G,top],[a,c,C,A,side],[c,e,E,C,edge],[e,g,G,E,side],[g,a,A,G,edge]]
}
function projection({angle,top,span}){
  const h=Math.cos(angle),v=Math.sin(angle),el=top?Math.PI/2:.79,si=Math.sin(el),co=Math.cos(el)
  const scale=440/span
  return ([x,y,z])=>[300+(x*h-z*v)*scale,189+((x*v+z*h)*si-y*co)*scale,(x*v+z*h)*co+y*si]
}
const points=p=>p.map(v=>v.slice(0,2).map(n=>n.toFixed(2)).join(',')).join(' ')
function volumes(boxes,project){
  return boxes.flatMap((box,bi)=>faces(box).map((face,fi)=>{
    const [a,b,c,d,fill]=face, p=[a,b,c,d].map(project)
    return {key:bi*5+fi,layer:box.layer,fill,p,depth:p.reduce((s,v)=>s+v[2],0)*.25}
  })).sort((a,b)=>a.layer-b.layer||a.depth-b.depth)
}
function Scene({label,span,boxes,children,floorMode=false}){
  const [angle,setAngle]=useState(initial),[top,setTop]=useState(false)
  const pointer=useRef(null),ignore=useRef(false)
  const project=projection({angle,top,span})
  return <div className={'unitScene'+(floorMode?' floorScene':'')}>
    <svg viewBox="0 0 600 370" role="group" aria-label={label} tabIndex={0}
      onKeyDown={e=>{if(e.target!==e.currentTarget)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setAngle(a=>a+(e.key==='ArrowLeft'?-.15:.15))}}}
      onPointerDown={e=>{if(e.button!==0)return;pointer.current={id:e.pointerId,x:e.clientX,a:angle};ignore.current=false}}
      onPointerMove={e=>{const p=pointer.current;if(!p||p.id!==e.pointerId||Math.abs(e.clientX-p.x)<5&&!ignore.current)return;ignore.current=true;e.currentTarget.setPointerCapture(e.pointerId);setAngle(p.a+(e.clientX-p.x)*.013)}}
      onPointerUp={()=>{pointer.current=null}}
      onPointerCancel={()=>{pointer.current=null;ignore.current=false}}
      onPointerLeave={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))pointer.current=null}}
      onClickCapture={e=>{if(ignore.current&&e.detail!==0){e.preventDefault();e.stopPropagation();ignore.current=false}}}>
      <ellipse cx="300" cy="259" rx="212" ry="61" fill="#19352a" opacity=".055"/>
      <g aria-hidden="true">{volumes(boxes,project).map(f=><polygon key={f.key} points={points(f.p)} fill={f.fill} stroke={f.fill} strokeWidth=".7"/>)}</g>
      {children?.(project)}
    </svg>
    <div className="sceneTools" aria-label="3D boshqaruvi">
      <button type="button" onClick={()=>setAngle(a=>a-.26)} aria-label="Chapga aylantirish"><RotateCcw size={16}/></button>
      <button type="button" onClick={()=>setAngle(a=>a+.26)} aria-label="O‘ngga aylantirish"><RotateCw size={16}/></button>
      <button type="button" onClick={()=>setTop(p=>!p)} aria-pressed={top}>{top?<Box size={16}/>:<Layers size={16}/>} {top?'3D ko‘rinish':'Tepadan'}</button>
    </div>
  </div>
}
export function UnitPage({data,flat}){
  const search=new URLSearchParams(location.search)
  const plan=data.plans[flat.plan]
  const sample=flat.unitId===data.walkthrough?.unitId
  const [mode,setMode]=useState(search.has('lite')?'2d':sample?'intro':'3d')
  const [tour,setTour]=useState(null)
  const [busy,setBusy]=useState(false)
  const [fallback,setFallback]=useState('')
  const back=buildingHref(flat,Number(search.get('podyezd')),search.has('lite'))
  const refs=useRef(null)
  function showPlan(message=''){
    setTour(null);setBusy(false);setFallback(message);setMode('2d')
    requestAnimationFrame(()=>refs.current?.focus({preventScroll:true}))
  }
  async function enter(software=false){
    if(busy)return
    const canvas=document.createElement('canvas')
    let gl=null
    if(!software){
      try{gl=canvas.getContext('webgl2',{alpha:false,antialias:true})}
      catch{ /* Some browsers reject graphics contexts in private mode. */ }
    }
    if(!software&&!gl){
      showPlan('WebGL 2 mavjud emas. 2D plan ochildi. 3D sayohatni protsessorda ham ko‘rishingiz mumkin.')
      return
    }
    setBusy(true)
    try{
      const {default:Page}=await import('./tour/Tour')
      setTour({Page,gl,canvas})
    }catch{
      showPlan('Sayohat yuklanmadi. 2D plandan foydalaning.')
    }finally{setBusy(false)}
  }
  const boxes=useMemo(()=>{
    if(mode!=='3d')return []
    const [w,d]=plan.drawing.size, cx=w/2, cz=d/2
    const base=[shape(-cx-5,-7,-cz-5,w+10,d+10,6,'#ddd4c7','#b1a090','#c2b09d',0)]
    plan.spaces.forEach(({name,rect:[a,b,rw,rd]},i)=>{
      const x=a-cx,z=b-cz,col=roomColors[i%roomColors.length],h=16
      base.push(shape(x,0,z,rw,rd,1,col,'#b8a48d','#c6b4a1',1))
      base.push(shape(x,1,z,rw,2,h,'#fff2dd','#c9b79f','#ded0bb'),shape(x,1,z+rd-2,rw,2,h,'#fff2dd','#c9b79f','#ded0bb'),shape(x,1,z,2,rd,h,'#fff2dd','#c9b79f','#ded0bb'),shape(x+rw-2,1,z,2,rd,h,'#fff2dd','#c9b79f','#ded0bb'))
      if(/Yotoqxona|Bolalar|Mehmonxona/.test(name)){
        base.push(shape(x+rw*.14,1,z+rd*.15,rw*.47,rd*.48,5,'#769386','#547364','#658373'))
      }else if(/Oshxona|Hammom/.test(name)){
        base.push(shape(x+rw*.14,1,z+rd*.12,rw*.7,rd*.17,6,'#f3eee3','#a69d90','#c7beb0'))
      }
    })
    return base
  },[plan,mode])
  if(tour)return <tour.Page data={data} flat={flat} back={back} surface={tour} close={showPlan}/>
  const model=mode==='3d'?<Scene boxes={boxes} span={Math.max(...plan.drawing.size)*1.38} label={'Xonadon №'+flat.number+' 3D modeli'}>{project=>
        plan.spaces.map(({name,rect:[x,z,w,d]},i)=>{const p=project([x+w/2-plan.drawing.size[0]/2,17,z+d/2-plan.drawing.size[1]/2]);return <g key={name} aria-hidden="true"><circle cx={p[0]} cy={p[1]} r="10" fill="#173a30"/><text x={p[0]} y={p[1]+4} textAnchor="middle" fill="white" fontSize="11">{i+1}</text></g>})}
      </Scene>:<div className="unitPlan"><Plan plan={plan} large/></div>
  if(sample)return <main className={'atelier '+mode}>
    <header className="atelierHead">
      <a href={back}><ArrowLeft size={18}/>Binoda ko‘rish</a>
      <strong><img src="/ayvon.svg" alt=""/>{data.name} <span>{data.type}</span></strong>
      <span>Namuna</span>
    </header>
    <section className="showroom" aria-label="Xonadon ko‘rinishi">
      <nav className="views" aria-label="Ko‘rinishni tanlang">
        {[['intro','Interyer',Armchair],['3d','3D model',Box],['2d','2D plan',Layers]].map(([key,title,Icon])=>
          <button key={key} aria-pressed={mode===key} onClick={()=>setMode(key)}><Icon size={16}/>{title}</button>)}
      </nav>
      {mode==='intro'?<>
        <img className="cover" src="/17/salon.webp" fetchPriority="high" alt="Mehmonxona. Yong‘oq yog‘ochi, ipak chiroqlar va atlas yostiqlar."/>
        <div className="coverCaption"><span>{String(flat.number).padStart(2,'0')}   /   {flat.plan}</span><i/> Mehmonxona</div>
      </>:model}
    </section>
    <section className="folio" aria-label="Xonadon ma’lumotlari">
      <div className="folioMeta"><span>{flat.floorId}-qavat   /   {flat.entranceId}-podyezd</span><span className={'status '+flat.status}>{data.statuses[flat.status]}</span></div>
      <h1>Xonadon <em>№{flat.number}</em></h1>
      <div className="attributes"><span>{plan.rooms} xona</span><span>{areaText(plan.area)}</span><span><Compass size={16}/>{positionName(data.layout,flat)}</span></div>
      <div className="quote">{formatPrice(flat.price)} <small>{data.currency}</small></div>
      {fallback&&<p className="notice" role="status">{fallback}</p>}
      <button ref={refs} className="enterTour" disabled={busy} onClick={()=>enter(!!fallback)}>
        <Footprints size={20}/>{busy?'Yuklanmoqda…':fallback?'3D turga kirish (CPU)':'3D ichkariga kirish'} <ArrowUpRight size={21}/>
      </button>
      <div className="journey">Dahliz <i/> Mehmonxona <i/> Balkon</div>
      <h2>Xonalar maydoni</h2>
      <ol>{plan.spaces.map(r=><li key={r.name}><span>{r.name}</span><b>{areaText(r.area)}</b></li>)}</ol>
      <p className="footnote">Interyer, manzara va narxlar namunaviy.</p>
    </section>
  </main>
  return <main className="unitPage">
    <header className="unitHeader"><a href={back}><ArrowLeft size={18}/> Binoda ko‘rish</a><strong>AYVON RESIDENCE</strong><span className="demo">Namuna</span></header>
    <section className="unitVisual"><div className="unitTitle"><p>{flat.floorId}-qavat · {flat.entranceId}-podyezd · {positionName(data.layout,flat)}</p><h1>Xonadon №{flat.number}</h1></div>
      <div className="viewSwitch"><button aria-pressed={mode==='3d'} onClick={()=>setMode('3d')}><Box size={16}/> 3D model</button><button aria-pressed={mode==='2d'} onClick={()=>setMode('2d')}><Layers size={16}/> 2D plan</button></div>
      {model}
    </section>
    <section className="unitInfo" aria-label="Xonadon ma’lumotlari">
      <div className="unitInfoHeading"><span>XONADON MA’LUMOTI</span><span className={'status '+flat.status}>{data.statuses[flat.status]}</span></div>
      <p className="unitPrice">{formatPrice(flat.price)} <small>{data.currency}</small></p>
      <div className="unitStats"><span><b>{plan.rooms}</b> xona</span><span><b>{areaText(plan.area)}</b> maydon</span></div>
      <h2>Xonalar</h2>
      <ol className="unitRooms">{plan.spaces.map(r=><li key={r.name}><span>{r.name}</span><b>{areaText(r.area)}</b></li>)}</ol>
      <p className="footnote">3D model, o‘lcham va narxlar namunaviy.</p>
    </section>
  </main>
}
