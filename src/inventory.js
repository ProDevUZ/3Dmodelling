export function findUnits(data, floor, rooms, range, entrance) {
  const {min=0,max=Infinity} = data.priceRanges.find(p=>p.id===range) ?? {}
  return data.apartments.filter(flat=>{
    if (floor && flat.floorId!==floor) return false
    if (entrance && flat.entranceId!==entrance) return false
    if (rooms && data.plans[flat.plan].rooms!==rooms) return false
    return flat.price>=min && flat.price<max
  })
}

export const formatPrice = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')
export const areaText = n => String(n).replace('.',',')+' m²'

export function unitHref(id, lite=false) { return '/xonadon/'+id+'/'+(lite?'?lite':'') }
export function routeUnit(data,pathname) {
  const match=/^\/xonadon\/([1-9]\d*)\/?$/.exec(pathname)
  return match?data.apartments.find(unit=>String(unit.unitId)===match[1]):undefined
}
export function selectionFromQuery(data,search){
  const q=new URLSearchParams(search)
  const unit=data.apartments.find(u=>String(u.unitId)===q.get('unit'))||null
  const entry=data.layout.entrances.find(o=>String(o.entranceId)===q.get('podyezd'))?.entranceId||0
  const n=Number(q.get('qavat'))
  const floor=unit?.floorId??(n>=1&&n<=data.floors&&Number.isInteger(n)?n:data.initialFloor)
  const entrance=unit&&entry!==unit.entranceId?0:entry
  return {unit,floor,entrance,cut:q.get('view')==='kesim'||(!unit&&q.has('qavat')&&q.get('view')!=='bino')}
}
export function buildingHref(unit,entrance=0,lite=false){
  const params=new URLSearchParams({unit:unit.unitId})
  if(entrance===unit.entranceId)params.set('podyezd',entrance)
  if(lite)params.set('lite','')
  return '/?'+params
}
