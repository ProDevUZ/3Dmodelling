// Local metres. North is -Z, west is -X. Only the three connected rooms
// have measured demo areas. Openings are taken from the type A drawing.
export function tourPlan(data) {
  const t=data.walkthrough
  const flat=data.apartments.find(u=>u.unitId===t.unitId)
  if(flat.slotId!=='NW'||flat.plan!=='A')throw Error('Tour is calibrated for A / NW')
  const {drawing,spaces}=data.plans[flat.plan]
  const room=name=>spaces.find(s=>s.name===name)
  const W=t.livingWidth,D=room('Mehmonxona').area/W
  const H=t.ceiling,T=t.wall,B=room('Balkon').area/W
  const x1=t.hallWest,x2=x1+t.hallWidth,Z=D+T+room('Dahliz').area/t.hallWidth
  const [bal,door,bed,kit,bath,entry]=drawing.doors
  const left=drawing.windows.find(([,y,,a])=>a===0&&y===6)
  const side=drawing.windows.find(([x,y,,a])=>a===90&&x===6&&y>32&&y<121)
  const north=drawing.windows.find(([x,y,,a])=>a===0&&x<110&&y===32)
  const mapX=u=>(u-6)*W/(110-6),mapY=v=>(v-32)*D/(121-32)
  const hallX=u=>x1+(u-80)*(x2-x1)/(152-80)
  const hallZ=v=>D+T+(v-121)*(Z-D-T)/(178-121)
  const A=mapX(bal[0]-19),E=mapX(bal[0])
  const L=Math.max(x1+.035,mapX(door[0])),R=L+.9
  const NW=[mapX(north[0]),mapX(north[0]+north[2])]
  const SW=[mapY(side[1]),mapY(side[1]+side[2])]
  const stop=-B-T
  const poles=Array.from({length:4},(_,i)=>mapX(left[0]+i*left[2]/3))
  const level=(flat.floorId-1)*data.floorHeight
  // Each box is [xMin, zMin, xMax, zMax, kind]. Collision and waypoint
  // routing share these footprints, including the open thresholds.
  const blocks=[]
  function add(a,b,c,d,tag='Devor'){blocks.push([a,b,c,d,tag])}
  add(-.2,stop-.15,W+.2,stop,'Panjara')
  add(-.2,stop,0,Z+.2);add(W,stop,W+.2,D+T)
  add(0,-T,NW[0],0);add(NW[0],-T,NW[1],0,'Deraza');add(NW[1],-T,A,0);add(E,-T,W,0)
  add(0,D,L,D+T);add(R,D,W,D+T)
  add(0,D+T,x1,Z);add(W,0,x2,D+T)
  add(x2,D+T,x2+.2,Z);add(x1,Z,x2,Z+.2,'Kirish eshigi')
  add(.13,.76,1.18,3.63,'Divan');add(1.1,2.64,1.9,3.63,'Divan')
  add(1.68,1.4,2.52,2.52,'Stol');add(4.28,1.01,4.8,3.41,'TV tumba')
  add(.12,.08,.83,.75,'Gul');add(4.04,.13,4.63,.78,'Gul')
  add(.14,3.82,.8,4.43,'Chiroq');add(1.26,4.15,2.98,4.5,'Javon')
  add(.01,stop,.55,-T,'Gul');add(4.18,stop,W,-T,'Gul')
  add(5.56,Z-.32,6.38,Z,'Javon')
  const points={
    entrance:{x:(L+R)/2,z:Z-.72,yaw:0,pitch:-.07},
    lounge:{x:3.95,z:4.27,yaw:-.541,pitch:-.142},
    balcony:{x:2.96,z:stop+B*.5,yaw:-.80,pitch:-.251}
  }
  return {...t,W,D,H,T,B,Z,x1,x2,A,E,L,R,NW,SW,stop,poles,level,blocks,points,
    front:hallX(entry[0]+9.5),bed:hallX(bed[0]+9.5),kit:hallZ(kit[1]+9.5),bath:hallZ(bath[1]+9.5)}
}
export const radius=.195
export function blocked(plan,x,z) {
  if(z<plan.stop+radius)return 'Panjara'
  if(x<radius||x>plan.x2-radius||z>plan.Z-radius)return 'Chegara'
  for(const [l,n,r,s,label] of plan.blocks){
    const u=Math.max(l-x,0,x-r),v=Math.max(n-z,0,z-s)
    if(u*u+v*v<radius*radius)return label
  }
  return null
}
export function move(plan,p,dx,dz) {
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.032))
  let reason=''
  for(let i=0;i<n;i++){
    if(dx){const stop=blocked(plan,p.x+dx/n,p.z)
      if(stop)reason=stop;else p.x+=dx/n}
    if(dz){const stop=blocked(plan,p.x,p.z+dz/n)
      if(stop)reason=stop;else p.z+=dz/n}
  }
  return reason
}
export const roomAt=(plan,p)=>p.z<-plan.T?'Balkon':p.z>plan.D+plan.T?'Dahliz':'Mehmonxona'
// A small 8-connected grid is built on demand. Smooth the path only
// when the entire shortcut clears obstacles, even at a door jamb.
export function clearLine(plan,a,b){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.016)||1
  for(let i=0;i<=n;i++) if(blocked(plan,a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false
  return true
}
export function route(plan,from,to) {
  if(clearLine(plan,from,to))return [from,to]
  const step=.095,width=Math.ceil(plan.x2/step)+1
  const id=(x,z)=>Math.round((z-plan.stop)/step)*width+Math.round(x/step)
  const root={x:from.x,z:from.z},queue=[root],seen=new Set()
  for(let i=0;i<queue.length;i++){
    const q=queue[i]
    if(Math.hypot(to.x-q.x,to.z-q.z)<.26&&clearLine(plan,q,to)){
      const path=[to]
      for(let cur=q;cur;cur=cur.prev)path.unshift({x:cur.x,z:cur.z})
      const result=[from]
      for(let j=0;j<path.length-1;){
        let k=path.length-1
        while(k>j+1&&!clearLine(plan,path[j],path[k]))k--
        result.push(path[k]);j=k
      }
      return result
    }
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
      const x=q.x+u*step,z=q.z+v*step,k=id(x,z)
      if(seen.has(k)||blocked(plan,x,z)||!clearLine(plan,q,{x,z}))continue
      seen.add(k);queue.push({x,z,prev:q})
    }
  }
  return []
}
