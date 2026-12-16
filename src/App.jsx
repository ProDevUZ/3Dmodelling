import React,{lazy,Suspense,useEffect,useRef,useState} from 'react'
import {Box,Armchair,Building2,Scan,Banknote,ChevronDown,ChevronRight,DoorOpen,Layers,Maximize,Minimize,Minus,Plus,RotateCcw,Pause,X,SlidersHorizontal} from 'lucide-react'
import Plan from './Plan'
import {areaText,findUnits,formatPrice,routeUnit,unitHref,selectionFromQuery} from './inventory'

import {positionName} from './facades.js'
import FloorScene from './FloorScene'
const UnitPage=lazy(()=>import('./UnitScene').then(m=>({default:m.UnitPage})))

function Drone(){
  return <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
    <rect x="9.1" y="9.1" width="5.8" height="5.8" rx="1.7"/>
    <path d="M5.2 5.2 10 10m4 0 4.8-4.8m0 13.6L14 14m-4 0-4.8 4.8"/>
    {[[5,5],[19,5],[5,19],[19,19]].map(([x,y])=><circle key={x+':'+y} cx={x} cy={y} r="3.6"/>)}
  </svg>
}
function IconButton({label,children,...props}){
  return <button className="iconButton" title={label} aria-label={label} {...props}>{children}</button>
}
function Viewer({data,api,state,dispatch,expanded,setExpanded}){
  const {unit,entrance,cut}=state
  const latest=useRef({state,dispatch})
  latest.current={state,dispatch}
  const doors=useRef([])
  useEffect(()=>{
    if(cut)api.current?.stop()
    else api.current?.select(unit,entrance)
  },[state])
  const surface=useRef(null),pin=useRef(null)
  const [flying,fly]=useState(false)
  const [mode,setMode]=useState('loading')
  useEffect(()=>{
    let disposed=false
    const fallback=()=>{
      api.current?.destroy()
      api.current=null
      setExpanded(false)
      fly(false)
      setMode('list')
    }
    if(new URLSearchParams(location.search).has('lite') || !surface.current.getContext('2d')){fallback();return}
    import('./viewer.js').then(({mountViewer})=>{
      if(disposed)return
      api.current=mountViewer(surface.current,pin.current,doors.current,data,hit=>latest.current.dispatch(hit),fly,fallback)
      const current=latest.current.state
      api.current.select(current.unit,current.entrance,false)
      setMode('ready')
    }).catch(error=>{
      console.error(error)
      if(!disposed) fallback()
    })
    return ()=>{disposed=true;api.current?.destroy();api.current=null}
  },[])
  return <section className={'viewer '+mode+(cut?' behind':'')} inert={cut} aria-label="3D bino">
    <div className="wordmark"><img src="/ayvon.svg" alt=""/><div><b>{data.name}</b><span>{data.type}</span></div></div>
    <canvas ref={surface} tabIndex={mode==='ready'?0:-1} aria-label="Binoni surib aylantiring, oyna yoki balkonni bosib xonadon tanlang. Klaviaturada yo‘nalish tugmalari va 1–8 raqamlaridan foydalaning."/>
    {mode==='loading'&&<div className="loadingRing" role="status" aria-label="Bino yuklanmoqda"/>}
    {mode==='list'&&<p>Ro‘yxat rejimi</p>}
    <div className="pin" ref={pin} aria-hidden="true">
      {unit&&<><span><strong>№{unit.number}</strong>{unit.floorId}-qavat · {unit.entranceId}-podyezd</span><i/><b/></>}
    </div>
    {data.layout.entrances.map(({entranceId:id},i)=><button
      key={id} ref={el=>doors.current[i]=el} className="doorPin" aria-label={id+'-podyezd kirishi'}
      aria-pressed={id===entrance} onClick={()=>dispatch({entranceId:id})}><span>{id}</span></button>)}
    {mode==='ready'&&<>
      <div className="fullscreen">
        {!expanded&&<button className="cutOpen" onClick={()=>dispatch({floorId:state.floor})}><Layers size={18}/> Qavat kesimi</button>}
        <IconButton label={expanded?'Kichraytirish':'To‘liq ekran'} onClick={()=>setExpanded(e=>!e)}>{expanded?<Minimize/>:<Maximize/>}</IconButton>
      </div>
      <button type="button" className={'drone'+(flying?' active':'')} aria-pressed={flying} onClick={()=>api.current.toggleFlight()}>
        {flying?<Pause size={19} fill="currentColor"/>:<Drone/>}{flying?'To‘xtatish':'Dron parvozi'}
      </button>
      {!expanded&&!unit&&(!entrance||data.apartments.find(f=>f.unitId===data.walkthrough?.unitId)?.entranceId===entrance)&&
        <a className="studioShortcut" href={unitHref(data.walkthrough.unitId)+(entrance?'?podyezd='+entrance:'')}><Armchair size={18}/>№{data.walkthrough.unitId} · Interyer</a>}
      <div className="navigation">
        <div className="zoom">
          <IconButton label="Yaqinlashtirish" onClick={()=>api.current.zoom(1.18)}><Plus/></IconButton>
          <IconButton label="Uzoqlashtirish" onClick={()=>api.current.zoom(1/1.18)}><Minus/></IconButton>
        </div>
        <IconButton label="Boshlang‘ich ko‘rinish" onClick={()=>api.current.reset()}><RotateCcw/></IconButton>
      </div>
    </>}
  </section>
}
function Status({data,status}){
  return <span className={'status '+status}>{data.statuses[status]}</span>
}
function Price({data,flat}){
  return <span className="price">{formatPrice(flat.price)} <span>{data.currency}</span></span>
}
function Filter({icon,title,value,options,change}){
  return <label className={'filter'+(value?' chosen':'')}>
    {icon}
    <select aria-label={title} value={value} onChange={e=>change(e.target.value)}>
      <option value="">{title}</option>
      {options.map(({id,label})=><option key={id} value={id}>{label}</option>)}
    </select>
    <ChevronDown/>
  </label>
}
export default function App({data}){
  const path=location.pathname
  if(path.startsWith('/xonadon/')){
    const flat=routeUnit(data,path)
    if(!flat)return <div className="empty"><h1>Xonadon topilmadi</h1><a href="/">Binoga qaytish</a></div>
    return <Suspense fallback={<p className="empty" role="status">Xonadon modeli yuklanmoqda…</p>}><UnitPage data={data} flat={flat}/></Suspense>
  }
  return <Building data={data}/>
}

function Selected({data,flat,entrance,api,onClose}){
  const [planOpen,setPlanOpen]=useState(false)
  const dialog=useRef(null)
  const plan=data.plans[flat.plan]
  const href=unitHref(flat.unitId)+(entrance?'?podyezd='+entrance:'')
  return <section className="selected" aria-label="Tanlangan xonadon" data-unit={flat.unitId}>
    <div className="selectedHeading">
      <h2>Xonadon №{flat.number}</h2>
      <Status data={data} status={flat.status}/>
      <IconButton label="Tanlovni bekor qilish" onClick={onClose}><X/></IconButton>
    </div>
    <div className="location">{flat.floorId}-qavat · {flat.entranceId}-podyezd · {positionName(data.layout,flat)}</div>
    <div className="selectedPrice">
      <Price data={data} flat={flat}/>
      <span>{plan.rooms} xona · {areaText(plan.area)}</span>
    </div>
    <div className="actions">
      <button onClick={()=>{api.current?.stop();setPlanOpen(true);dialog.current.showModal()}}><Scan size={17}/>2D plan</button>
      <a href={href}><Box size={18}/>3D xonadonni ochish</a>
    </div>
    <dialog ref={dialog} aria-label="2D plan" onClose={()=>setPlanOpen(false)} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      {planOpen&&<div className="detail">
        <div className="detailHeading"><h2>№{flat.number} · {areaText(plan.area)}</h2>
          <IconButton label="Yopish" onClick={()=>dialog.current.close()}><X/></IconButton></div>
        <div className="planLarge"><Plan plan={plan} large/></div>
        <div className="legend">{plan.spaces.map((room,i)=><div key={room.name}><b>{i+1}</b>{room.name}<strong>{areaText(room.area)}</strong></div>)}</div>
        <p className="footnote">Namuna · {flat.floorId}-qavat · {flat.entranceId}-podyezd</p>
      </div>}
    </dialog>
  </section>
}

function Building({data}){
  const [state,setState]=useState(()=>selectionFromQuery(data,location.search))
  const {floor,unit,cut,entrance}=state
  const [rooms,setRooms]=useState('')
  const [range,setRange]=useState('')
  const [expanded,setExpanded]=useState(false)
  const api=useRef(),list=useRef()
  const visible=findUnits(data,floor,Number(rooms),range,entrance)
  const clear=()=>{setRange('');setRooms('')}
  function change(next,scroll=true){
    setExpanded(false)
    setState(next)
    const q=new URLSearchParams(location.search)
    for(const name of ['qavat','unit','view','podyezd'])q.delete(name)
    if(next.entrance)q.set('podyezd',next.entrance)
    if(next.unit)q.set('unit',next.unit.unitId)
    if(!next.unit||next.cut)q.set('qavat',next.floor)
    if(next.cut)q.set('view','kesim')
    else if(!next.unit)q.set('view','bino')
    const target='/?'+q
    if(location.search!=='?'+q)history.replaceState(null,'',target)
    if(scroll){
      if(list.current)list.current.scrollTop=0
      if(window.matchMedia('(max-width:850px)').matches)window.scrollTo({top:0,behavior:'instant'})
    }
  }
  function choose(flat){
    if(entrance&&flat.entranceId!==entrance)return
    if(!visible.includes(flat)&&!findUnits(data,flat.floorId,+rooms,range,entrance).includes(flat))clear()
    change({unit:flat,floor:flat.floorId,entrance,cut:false})
  }
  function selectEntrance(id){
    const permitted=findUnits(data,null,null,null,id)
    change({entrance:id,floor:permitted.some(u=>u.floorId===floor)?floor:permitted[0].floorId,unit:null,cut})
  }
  function dispatch({unitId,floorId,entranceId}){
    if(unitId)choose(data.apartments.find(flat=>flat.unitId===unitId))
    else if(entranceId)selectEntrance(entranceId)
    else if(floorId)change({...state,floor:floorId,unit:unit?.floorId===floorId?unit:null,cut:cut||!!api.current})
  }
  function filter(nextRooms,nextRange){
    if(unit&&!findUnits(data,floor,+nextRooms,nextRange,entrance).includes(unit))change({...state,unit:null},false)
    setRooms(nextRooms);setRange(nextRange)
  }
  useEffect(()=>{
    function onKey(e){
      if(e.key==='Escape'&&!document.querySelector('dialog[open]')){
        if(expanded)setExpanded(false)
        else if(cut)change({...state,cut:false})
      }
    }
    function pop(){clear();setState(selectionFromQuery(data,location.search))}
    window.addEventListener('keydown',onKey)
    window.addEventListener('popstate',pop)
    return ()=>{window.removeEventListener('keydown',onKey);window.removeEventListener('popstate',pop)}
  },[state,expanded])
  const counts=[...new Set(Object.values(data.plans).map(p=>p.rooms))].sort()
  const entries=data.layout.entrances
  const levels=[...new Set(findUnits(data,null,0,'',entrance).map(u=>u.floorId))].sort((a,b)=>a-b)
  return <main className={'building'+(expanded?' expanded':'')+(cut?' inCut':'')}>
    <Viewer {...{data,state,dispatch,api,expanded,setExpanded}}/>
    {cut&&<FloorScene key={floor+'-'+entrance} data={data} state={state} visible={visible}
      choose={choose} showBuilding={()=>change({...state,cut:false})}/>}
    <aside aria-label="Xonadonlar" ref={list}>
      <div className="panelInner">
        {unit&&!cut&&<Selected key={unit.unitId} api={api} data={data} flat={unit} entrance={entrance} onClose={()=>change({...state,unit:null})}/>}
        <header><h1>Xonadon tanlash</h1><span className="demo">{data.layout.label}</span></header>
        <div className="entries" role="group" aria-label="Podyezd tanlash">
          <button aria-pressed={!entrance} onClick={()=>selectEntrance(0)}><Building2 size={16}/>Barchasi</button>
          {entries.map(({entranceId:id})=><button key={id} aria-pressed={entrance===id} onClick={()=>selectEntrance(id)}>{id}-podyezd</button>)}
        </div>
        <div className="floorLabel"><Layers size={18}/>Qavatni tanlang
          <button onClick={()=>change({...state,cut:!cut})}>{cut?'Binoda ko‘rish':'Qavat kesimi'}</button>
        </div>
        <div className="floorButtons" role="group" aria-label="Qavatni tanlang">
          {levels.map(n=><button key={n} aria-label={n+'-qavat'} aria-pressed={n===floor} onClick={()=>dispatch({floorId:n})}>{n}</button>)}
        </div>
        <div className="filters">
          <Filter icon={<DoorOpen/>} title="Xona soni" value={rooms} change={v=>filter(v,range)} options={counts.map(id=>({id,label:id+' xonali'}))}/>
          <Filter icon={<Banknote/>} title="Narx" value={range} change={v=>filter(rooms,v)} options={data.priceRanges}/>
        </div>
        <section className="results">
          <div className="resultHeader" aria-live="polite">
            <h2>{floor}-qavat</h2>
            <div>{visible.length} ta xonadon{(rooms||range)&&<button className="clear" aria-label="Filtrlarni tozalash" onClick={clear}><X size={16}/></button>}</div>
          </div>
          <div className="cards">
            {visible.map(flat=>{
              const plan=data.plans[flat.plan]
              return <button className="card" key={flat.unitId} data-unit={flat.unitId} aria-pressed={unit===flat} onClick={()=>choose(flat)}>
                <span className="thumbnail"><Plan plan={plan}/></span>
                <span className="info">
                  <span className="cardHeading"><b>№{flat.number}</b><small>{flat.entranceId}-podyezd</small><Status data={data} status={flat.status}/></span>
                  <span className="summary">{plan.rooms} xona<i/>{areaText(plan.area)}</span>
                  <span className="cardBottom"><Price flat={flat} data={data}/><ChevronRight size={18}/></span>
                </span>
              </button>
            })}
            {visible.length===0&&<div className="empty"><SlidersHorizontal/><h3>Mos xonadon topilmadi</h3><button onClick={clear}>Filtrlarni tozalash</button></div>}
          </div>
        </section>
      </div>
    </aside>
  </main>
}
