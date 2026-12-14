import React from 'react'

// Furniture is drawn in each room's local coordinates so the small preview
// and the numbered drawing in the dialog always use the same geometry.
function Furniture({room}) {
  const [x,y,w,h]=room.rect
  const tiled=['Hammom','Balkon','Oshxona'].includes(room.name)
  return <g transform={`translate(${x} ${y})`} stroke="#a59e93" strokeWidth="1" fill="#faf9f6">
    <rect width={w} height={h} fill={tiled?'#e8e9e6':'#f5f0e8'} stroke="none"/>
    {Array.from({length:Math.floor(w/8)},(_,i)=><path key={i} d={`M${(i+1)*8} 0v${h}`} stroke={tiled?'#d5d7d5':'#ebe3d8'} strokeWidth=".7"/>)}
    {tiled && Array.from({length:Math.floor(h/8)},(_,i)=><path key={i} d={`M0 ${(i+1)*8}h${w}`} stroke="#d5d7d5" strokeWidth=".7"/>)}
    {room.name==='Mehmonxona' && <>
      <rect x="12" y="14" width={w*.55} height="52" rx="1" stroke="#d1c7b9" fill="#e7e1d6"/>
      <rect x="3" y="13" width="19" height="56" rx="3" fill="#eeeae5"/>
      {[17,33,49].map(a=><rect key={a} x="8" y={a} width="14" height="16" rx="2"/>)}
      <rect x="3" y="54" width="33" height="15" rx="2"/>
      <rect x="35" y="24" width="18" height="25" rx="3" fill="#fbfaf7"/>
      <rect x={w-10} y="20" width="8" height="36" fill="#d7c9b3"/>
      <path d={`M${w-9} 26v24`} strokeWidth="2.4" stroke="#73716b"/>
      <circle cx="9" cy="7" r="5" fill="#91a888" stroke="#8e9a74"/>
    </>}
    {/Yotoqxona|Bolalar/.test(room.name) && <>
      <rect x="4" y="6" width="53" height="52" rx="2" fill="#e4dbce" stroke="none"/>
      <rect x="3" y="9" width="46" height="44" rx="2"/>
      <rect x="6" y="12" width="10" height="17" rx="1.5"/>
      <rect x="6" y="32" width="10" height="17" rx="1.5"/>
      <path d="M18 10H48V52H18Z" fill="#e8e4dc"/><path d="M22 10V52"/>
      <rect x={w-15} y="3" width="13" height="47" fill="#dbd0c1"/>
      <path d={`M${w-15} 18h13m-13 16h13`}/>
      <rect x="4" y="56" width="12" height="11"/>
    </>}
    {room.name==='Oshxona' && <g transform={x<20?'translate('+w+' 0) scale(-1 1)':undefined}>
      <path d={`M2 2 H${w-2}V${h-2}h-11V13H2Z`} fill="#e0d7cb"/>
      <rect x={w-30} y="3" width="13" height="8" rx="2"/>
      {[0,1,2,3].map(i=><circle key={i} cx={w-10+i%2*5} cy={18+Math.floor(i/2)*5} r="1.8"/>)}
      <g transform={`translate(${w*.36} ${h*.63})`}>
        <rect x="-5" y="-14" width="10" height="28" rx="3"/><rect x="-14" y="-5" width="28" height="10" rx="3"/>
        <circle r="10" fill="#fffefa"/>
      </g>
    </g>}
    {room.name==='Hammom' && <>
      <rect x="2" y="2" rx="2" width={w-4} height="15"/><rect x="4" y="4" rx="4" width={w-8} height="11"/>
      <rect x={w-14} y={h-14} width="12" height="12"/><circle cx={w-8} cy={h-8} r="4"/>
      <rect x="4" y={h-14} width="9" height="12" rx="4"/>
    </>}
    {room.name==='Balkon' && <>
      <circle cx="9" cy="10" r="6" fill="#99ae80" stroke="#84916f"/>
      <circle cx={w-10} cy={h-10} r="6"/><rect x={w-25} y={h-14} width="7" height="9" rx="2"/>
    </>}
  </g>
}
export default function Plan({plan,large=false}){
  const {size,outline,partitions,doors,windows}=plan.drawing
  return <svg className="plan" viewBox={`0 0 ${size.join(' ')}`} aria-label={large?'Xonadon plani':undefined} aria-hidden={!large}>
    <path d={outline} fill="#f4f1ec"/>
    {plan.spaces.map(room=><Furniture key={room.name} room={room}/>)}
    <g fill="none" stroke="#32373b" strokeLinejoin="miter">
      <path d={partitions} strokeWidth="4.2"/><path d={outline} strokeWidth="6"/>
      {doors.map(([x,y,a],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
        <path d="M0 0H19" stroke="#fff" strokeWidth="6.5"/>
        <path d="M0 0v-19a19 19 0 0 1 19 19" strokeWidth="1.1" stroke="#868885"/>
      </g>)}
      {windows.map(([x,y,l,a],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
        <rect width={l} height="5" y="-2.5" strokeWidth=".9" fill="#e1f0f7"/>
        <path d={`M0 0h${l}M${l/2} -2.5v5`} stroke="#657884" strokeWidth=".8"/>
      </g>)}
    </g>
    {large&&plan.spaces.map(({name,rect:[x,y,w,h]},i)=><g key={name} transform={`translate(${x+w/2} ${y+h/2})`}>
      <circle r="8.5" fill="#175ed0" stroke="white" strokeWidth="1"/>
      <text y="3.3" fontSize="9" fill="#fff" textAnchor="middle" fontWeight="700">{i+1}</text>
    </g>)}
  </svg>
}
