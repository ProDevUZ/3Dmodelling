import React,{useRef,useState} from 'react'
import {Box,Building2,Layers,RotateCcw,RotateCw,DoorOpen} from 'lucide-react'
import {areaText,findUnits} from './inventory'
import {exteriorEdges} from './facades'

const palette={free:'#deeee4',held:'#fff0d4',sold:'#efe4e2'}
const colors={free:'#1e6952',held:'#8a590f',sold:'#915146'}
const coreNames={lift:'Lift shaxtasi',stairs:'Zinapoya',hall:'Umumiy yo‘lak'}
const rect=([x,z,w,d])=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]]
const poly=points=>points.map(p=>p.join(',')).join(' ')
function keyPress(action){
  return e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action()}}
}
export default function FloorScene({data,state,visible,choose,showBuilding}){
  const {floor,entrance,unit}=state
  const {layout}=data
  const units=findUnits(data,floor)
  const [angle,rotate]=useState(0)
  const [top,setTop]=useState(true)
  const [active,setActive]=useState(null)
  const drag=useRef(null),ignore=useRef(false)
  const a=top?0:angle, c=Math.cos(a), s=Math.sin(a), tilt=top?1:.72
  const project=([x,z],y=0)=>[x*c-z*s,(x*s+z*c)*tilt-y*(top?0:.76)]
  const flatMatrix='matrix('+[c,s*tilt,-s,c*tilt,0,0].join(' ')+')'
  const selected=type=>active?.type===type
  const pickCore=(id,type)=>setActive({id,type})
  const coreActive=(id,type)=>selected(type)&&active.id===id
  const permits=id=>!entrance||entrance===id
  const clearGesture=()=>{drag.current=null}
  const plate=rect([-layout.halfWidth,-layout.halfDepth,layout.halfWidth*2,layout.halfDepth*2])
  const showCore=(e,type)=>{
    const id=e.entranceId,on=coreActive(id,type),[x,z,w,h]=e[type]
    const tap=()=>pickCore(id,type)
    const isLift=type==='lift'
    return <g key={type} role="button" aria-label={id+'-podyezd · '+coreNames[type]} aria-pressed={on} tabIndex={0} onClick={tap} onKeyDown={keyPress(tap)} className="corePart">
      <rect x={x} y={z} width={w} height={h} rx=".06" fill={on?'#1a705b':isLift?'#c3dce9':'#d7cdc0'} stroke={on?'#075340':'#405353'} strokeWidth=".13"/>
      <g stroke={on?'#fff':'#3c565b'} strokeWidth=".066" fill="none" pointerEvents="none">
        {isLift?<><path d={`M${x+.21} ${z+.21}l${w-.42} ${h-.42} M${x+w-.21} ${z+.21}l${-w+.42} ${h-.42}`}/>
          <rect x={id===1?x+w-.14:x-.14} y={z+h/2-.53} width=".28" height="1.06" fill="#fbf8ec"/>
        </>:<>
          <path d={`M${x+w/2} ${z+.55}V${z+h}`} strokeWidth=".13"/>
          {Array.from({length:10},(_,j)=><path key={j} d={`M${x} ${z+.58+j*(h-.62)/10}h${w}`}/>)}
          <path d={`M${x+.45} ${z+h-.28}v${.58-h}h${w-.9}v${h-.75}m-.3 -.43 .3 .43 .3 -.43`} strokeWidth=".11"/>
        </>}
      </g>
    </g>
  }
  return <section className="cutaway" aria-label="Qavat kesimi">
    <div className="floorHead">
      <div><span className="eyebrow">AYVON RESIDENCE · NAMUNA</span><h2>{floor}-qavat kesimi</h2></div>
      <button className="returnButton" onClick={showBuilding}><Building2 size={18}/>Binoga qaytish</button>
    </div>
    <div className="cutFrame">
      <svg viewBox={top?'-12.8 -9.7 25.6 19.9':'-14.8 -11.4 29.6 23.2'} aria-label={floor+'-qavat sxemasi'} className={top?'top':'angled'}
        onPointerDown={e=>{ignore.current=false;drag.current={x:e.clientX,y:e.clientY,angle}}}
        onPointerMove={e=>{
          const start=drag.current
          if(!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)<6)return
          ignore.current=true
          if(!top){e.currentTarget.setPointerCapture(e.pointerId);rotate(start.angle+(e.clientX-start.x)*.012)}
        }}
        onPointerUp={clearGesture} onPointerCancel={clearGesture}
        onClickCapture={e=>{if(ignore.current&&e.detail){e.preventDefault();e.stopPropagation()}}}>
        <defs>
          <pattern id="inactive" width=".58" height=".58" patternUnits="userSpaceOnUse">
            <rect width=".58" height=".58" fill="#e7eee9"/>
            <path d="M0 .58L.58 0" stroke="#cad9d1" strokeWidth=".035"/>
          </pattern>
          <pattern id="tile" width=".66" height=".66" patternUnits="userSpaceOnUse"><rect width=".66" height=".66" fill="#fdfaf2" stroke="#e0daca" strokeWidth=".026"/></pattern>
          <pattern id="boards" width="1.62" height=".38" patternUnits="userSpaceOnUse"><path d="M0 0H1.62M.4 0V.38" fill="none" stroke="#375344" opacity=".16" strokeWidth=".035"/></pattern>
        </defs>
        {!top&&plate.map((v,i)=>{
          const u=plate[(i+1)%4]
          return <polygon key={i} points={poly([project(v),project(u),project(u,-.88),project(v,-.88)])} fill={i%2?'#789288':'#a4b7aa'}/>
        })}
        <g transform={flatMatrix}>
          <polygon points={poly(plate)} fill="url(#inactive)" stroke="#204639" strokeWidth=".28"/>
          {layout.entrances.filter(e=>permits(e.entranceId)).map(e=>{
            const id=e.entranceId,tap=()=>pickCore(id,'hall')
            return <g key={id}>
              <polygon points={poly(e.hall)} fill={coreActive(id,'hall')?'#a4ddbf':'url(#tile)'} stroke="#354e43" strokeWidth=".14"
                className="corePart" tabIndex="0" aria-label={id+'-podyezd · Umumiy yo‘lak'} role="button" onKeyDown={keyPress(tap)} onClick={tap}/>
              {showCore(e,'stairs')}{showCore(e,'lift')}
              <path d={`M${e.portal[0]+.15} ${layout.halfDepth}h${e.portal[1]-e.portal[0]-.3}`} stroke="#168369" strokeWidth=".22"/>
            </g>
          })}
          {units.map(flat=>{
            const id=flat.unitId,slot=layout.slots[flat.slotId],match=visible.includes(flat),picked=unit===flat
            const [x,z]=slot.door
            const up=slot.label[1]<z?-1:1
            const action=()=>match&&choose(flat)
            if(!permits(flat.entranceId))return null
            return <g key={id} className={'footprint'+(match?'':' unavailable')} tabIndex={match?0:-1} data-unit={id} role="button" aria-disabled={!match}
              aria-label={'Xonadon №'+flat.number+' · '+flat.entranceId+'-podyezd'} onClick={action} onKeyDown={keyPress(action)}>
              <polygon points={poly(slot.outline)} fill={picked?'#a2e6cb':palette[flat.status]} stroke="#344e48" strokeWidth=".16"/>
              <polygon points={poly(slot.outline)} fill="url(#boards)" pointerEvents="none"/>
              {exteriorEdges(layout,flat.slotId).map(({side,axis,constant,from,to})=>{
                const d=to-from
                return <g key={side}>{[.13,.58].map(t=>{
                  const start=from+d*t,end=start+d*.29
                  const coords=axis==='x'?{x1:start,x2:end,y1:constant,y2:constant}:{x1:constant,x2:constant,y1:start,y2:end}
                  return <g key={t}><line {...coords} stroke="#d9f3ff" strokeWidth=".25"/><line {...coords} stroke="#5491a3" strokeWidth=".065"/></g>
                })}</g>
              })}
              <g transform={`translate(${x},${z}) scale(1,${up})`}>
                <path d="M-.56 0H.56" stroke="#fdfaf2" strokeWidth=".22"/>
                <path d="M-.54 0V1.08A1.08 1.08 0 0 0 .54 0" fill="none" stroke="#875018" strokeWidth=".074"/>
                <path d="M-.54 0V1.08" stroke="#a66423" strokeWidth=".14"/>
              </g>
            </g>
          })}
        </g>
        <g pointerEvents="none">
          {units.filter(flat=>permits(flat.entranceId)).map(flat=>{
            const [x,y]=project(layout.slots[flat.slotId].label)
            return <g key={flat.unitId} transform={`translate(${x},${y})`} textAnchor="middle" opacity={visible.includes(flat)?1:.33}>
              <rect x="-1.66" y="-.92" width="3.32" height="1.58" rx=".44" fill={colors[flat.status]}/>
              <text y=".19" fontSize=".93" fill="white" fontWeight="800">№{flat.number}</text>
              {top&&<text y="1.58" fontSize=".69" fill="#294b44" fontWeight="750">{areaText(data.plans[flat.plan].area)}</text>}
            </g>
          })}
          {top&&<><text x="0" y="-8.82" textAnchor="middle" fontSize=".69" fill="#45675e" fontWeight="800" letterSpacing=".12">SHIMOL</text>
            {layout.entrances.filter(e=>permits(e.entranceId)).map(({entranceId:id})=><g key={id}>
              <text x={id===1?-2.8:2.8} y="9.45" textAnchor="middle" fontSize=".78" fontWeight="800" fill="#225b4e">{id}-podyezd</text>
              <text x={id===1?-.96:1.59} y="0" transform={`rotate(-90 ${id===1?-.96:1.59} 0)`} textAnchor="middle" fill="#6c715f" fontSize=".69" fontWeight="700">Yo‘lak</text>
            </g>)}
          </>}
        </g>
      </svg>
    </div>
    <div className="cutControls">
      <div className="sceneTools">
        {!top&&<><button aria-label="Chapga aylantirish" onClick={()=>rotate(a=>a-.3)}><RotateCcw size={16}/></button><button aria-label="O‘ngga aylantirish" onClick={()=>rotate(a=>a+.3)}><RotateCw size={16}/></button></>}
        <button onClick={()=>{if(top)rotate(.32);setTop(!top)}}>{top?<Box size={17}/>:<Layers size={17}/>}{top?'3D kesim':'Tepadan'}</button>
      </div>
      <div className="coreLegend">
        {Object.entries(coreNames).map(([key,label])=><button key={key} aria-pressed={selected(key)} onClick={()=>setActive(selected(key)?null:{id:entrance||active?.id||1,type:key})}><i className={key}/>{label}</button>)}
        <span><DoorOpen size={16}/>Eshik</span>
      </div>
    </div>
    <p className="coreMessage" role="status">{active?active.id+'-podyezd · '+coreNames[active.type]+' · '+floor+'-qavat':'Xonadon yoki umumiy maydonni tanlang.'}</p>
  </section>
}
