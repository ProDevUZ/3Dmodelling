// All exterior intervals are perimeter edges of the same measured-in-model-units
// polygons that draw the cutaway. No list-index or screen-quadrant picking.
export function exteriorEdges(layout,slotId){
  const {halfWidth:w,halfDepth:d,slots}=layout
  const pts=slots[slotId].outline
  return pts.flatMap(([x,z],i)=>{
    const [u,v]=pts[(i+1)%pts.length]
    if(x===u && Math.abs(x)===w)
      return [{side:x>0?'east':'west',axis:'z',from:Math.min(z,v),to:Math.max(z,v),constant:x}]
    if(z===v && Math.abs(z)===d)
      return [{side:z>0?'south':'north',axis:'x',from:Math.min(x,u),to:Math.max(x,u),constant:z}]
    return []
  })
}
export function positionName(layout,flat){
  return exteriorEdges(layout,flat.slotId).sort((a,b)=>a.axis.localeCompare(b.axis))
    .map(edge=>layout.facades[edge.side]).join(' · ')
}
export function cameraBearing(layout,flat){
  let x=0,z=0
  for(const edge of exteriorEdges(layout,flat.slotId)){
    if(edge.axis==='z')x=Math.sign(edge.constant)
    else z=Math.sign(edge.constant)
  }
  return Math.atan2(x*.8,z)
}
