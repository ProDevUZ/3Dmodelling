import {kit,random} from './build.js'
const wood={color:'#b78457',map:'oak',repeat:[1.4,1.7],rough:.46}
const walnut={...wood,color:'#895742'}
const ivory={color:'#f9f3e8',map:'plaster',rough:.94}
const linen={color:'#eadac4',map:'weave',repeat:[2,1],rough:.91}
const brass={color:'#bc905d',rough:.29,metal:.52}
const frame={color:'#423d36',rough:.35,metal:.32}
const glass={color:'#b6e1f5',alpha:.105,rough:.16,metal:.2}
const goldLight={color:'#ffdeac',power:1.2}
const PI=Math.PI

export function room(plan){
  const {W,D,H,T,Z,x1,x2,A,E,L,R,stop,rail,NW,SW}=plan
  const out=[],{surface,box,rod,ball,round}=kit(out),rng=random(45)
  // Planes use metres. Densely sample only surfaces that receive daylight.
  const grid=(w,step=.11)=>Math.ceil(w/step)
  function horizontal(x0,x1,z0,z1,y,m,flip=false,step=.11){
    surface(grid(x1-x0,step),grid(z1-z0,step),(u,v)=>[x0+(x1-x0)*u,y,z1-(z1-z0)*v],m,flip)
  }
  function face(x,z,a,b,y,h,material=ivory,step=.11) {
    if(h<.001)return
    surface(grid(Math.hypot(x-a,z-b),step),grid(h,step),(u,v)=>[x+(a-x)*u,y+h*v,z+(b-z)*u],material)
  }
  function wall(x,z,a,b){
    face(x,z,a,b,0,H)
    const w=Math.abs(a-x),d=Math.abs(b-z)
    box((x+a)/2,.047,(z+b)/2,w||.048,.094,d||.048,'#ded1ba')
  }
  const floor={color:'#d7b284',map:'parquet',repeat:[1,1],rough:.43}
  horizontal(0,W,0,D,.0,floor,false,.055)
  horizontal(0,W,0,D,H,ivory,true)
  horizontal(x1,x2,D,Z,0,{...floor,repeat:[.65,.56]})
  horizontal(x1,x2,D,Z,H,ivory,true)
  horizontal(0,W,stop,0,-.012,{color:'#c5b9a6',map:'tile',repeat:[6,1]},false,.075)
  horizontal(0,W,stop,0,H+.06,ivory,true)
  wall(W,0,W,D)
  wall(W,D,R,D);wall(L,D,0,D)
  face(R,D,L,D,2.34,H-2.34)
  wall(x1,D+T,L,D+T);wall(R,D+T,x2,D+T)
  face(L,D+T,R,D+T,2.34,H-2.34)
  for(const x of [L,R]){
    box(x,1.16,D+T*.5,.065,2.32,T+.09,wood)
    box(x,1.16,D+T+.035,.10,2.32,.018,walnut)
  }
  box((L+R)/2,2.33,D+T*.5,R-L+.08,.083,T+.09,wood)
  wall(x1,Z,x1,D+T);wall(x2,D+T,x2,Z);wall(x2,Z,x1,Z)
  function door(x,z,angle){
    const place=(u,y,w,h,t,m,depth=.027)=>box(x+u*Math.cos(angle)+depth*Math.sin(angle),y,z-u*Math.sin(angle)+depth*Math.cos(angle),w,h,t,m,[0,angle,0],.24)
    place(0,1.14,1,2.28,.025,frame)
    place(0,1.12,.91,2.24,.03,wood,.049)
    for(const i of [-1,1])place(i*.5,1.14,.072,2.28,.05,walnut,.05)
    place(0,2.28,1.07,.075,.05,walnut,.05)
    place(.35,1,.045,.21,.035,frame,.095);place(.29,1.03,.16,.034,.036,brass,.13)
  }
  door(plan.bed,D+T,0);door(x1,plan.kit,PI/2);door(x2,plan.bath,-PI/2);door(plan.front,Z,PI)
  box(5.97,1.39,Z-.14,.82,2.78,.28,wood,null,.17)
  for(let i=0;i<11;i++)box(5.61+i*.072,1.39,Z-.295,.05,2.76,.035,walnut)
  for(let i=0;i<3;i++)rod([4.6,H-.015,5+i*.74],[4.6,H-.04,5+i*.74],.068,goldLight)
  // West-facing picture window and north-facing balcony glazing.
  const [U,V]=NW,[S,Q]=SW
  wall(0,D,0,Q);wall(0,S,0,0)
  face(0,Q,0,S,0,.42);face(0,Q,0,S,2.66,H-2.66)
  for(const z of [S,(S+Q)/2,Q])box(.012,1.54,z,.107,2.27,.06,frame)
  for(const y of [.42,2.66])box(-.03,y,(S+Q)/2,.19,.058,Q-S+.06,frame)
  box(.0,.378,(S+Q)/2,.235,.06,Q-S+.16,'#e8dbbf')
  face(-.015,Q,-.015,S,.45,2.18,glass,1)
  for(const [a,b] of [[0,U],[V,A],[E,W]]){
    wall(a,0,b,0)
    face(b,-T,a,-T,0,H,{...ivory,color:'#d6bfa6'})
  }
  for(const [a,b] of [[U,V],[A,E]]){
    face(a,0,b,0,2.61,H-2.61)
    face(b,-T,a,-T,2.61,H-2.61,ivory)
    box((a+b)/2,2.602,-T/2,b-a+.06,.066,T+.035,frame)
    for(const x of [a,b])box(x,1.3,-T/2,.061,2.6,T+.035,frame)
    box((a+b)/2,.016,-T/2,b-a,.032,T,frame)
  }
  box((U+V)/2,1.3,-.08,.04,2.57,.047,frame)
  face(U,-.065,V,-.065,.02,2.55,glass,.5)
  face(V,-.07,U,-.07,.02,2.55,glass,.5)
  // The sliding leaf is parked on the wall to leave the passage clear.
  for(const x of [E+.027,2*E-A+.035])box(x,1.285,.043,.051,2.55,.047,frame)
  for(const y of [.054,2.56])box(E+(E-A)/2,y,.04,E-A,.042,.052,frame)
  face(E,.042,2*E-A,.042,.04,2.52,glass,1)
  rod([E+.112,.87,.118],[E+.112,1.26,.118],.014,brass)
  for(const y of [.88,1.25])rod([E+.11,y,.12],[E+.11,y,.045],.014,brass)
  for(const x of [.0,W]){
    box(x,1.43,stop/2,.07,2.94,-stop,'#e7dac6',null,.21)
  }
  const posts=[0,...plan.poles,W]
  for(const x of posts)box(x,rail/2,stop,.035,rail,.045,frame)
  box(W/2,rail,stop,W,.044,.061,frame)
  box(W/2,.044,stop,W,.088,.1,frame)
  for(let i=1;i<posts.length;i++)face(posts[i-1],stop,posts[i],stop,.08,rail-.09,{...glass,alpha:.16},.55)
  // Folded drapery, with warm recessed cornices.
  function drape(x,z,width,side=false,color='#ebdfcf'){
    const mat={...linen,color,repeat:[.6,2.4],two:true}
    surface(38,13,(u,v)=>{
      const s=u*width*(1.11-.15*v)+.016*Math.sin(4*v+7*u)
      const f=.065*Math.sin(31*u+.63*v)+.012*Math.sin(68*u)
      return [x+(side?f:s),.024+v*(H-.10)+.015*Math.sin(19*u)*(1-v),z+(side?s:f)]
    },mat,side)
  }
  drape(.01,.135,.52);drape(1.66,.13,.207);drape(4.15,.14,.56,false,'#bdab91')
  drape(.107,.64,.55,true);drape(.114,3.22,.51,true)
  for(const [x,z,w,d] of [[W*.5,.196,W,.058],[.205,D*.5,.056,D],[W*.5,D-.14,W,.08],[W-.158,D*.5,.05,D]]){
    box(x,H-.052,z,w,.105,d,'#e8d6bc')
    box(x,H-.107,z,w,.009,d,goldLight)
  }
  // Hand-tufted rug and low, modular linen sofa.
  const rug={map:'rug',color:'#d9c6aa',rough:.98}
  horizontal(.46,3.27,.70,3.79,.014,rug,false,.054)
  for(const z of [.68,3.81])box(1.86,.009,z,2.78,.012,.04,'#b3a083')
  const flax={...linen,color:'#e8d6ba'}
  round(.649,.216,2.178,1.012,.32,2.87,.1,flax)
  round(.301,.56,2.14,.32,.78,2.57,.105,flax)
  for(const z of [.865,3.49])round(.68,.447,z,1.045,.702,.243,.094,flax)
  for(let j=0;j<3;j++){
    const z=1.385+j*.80
    if(j===2)round(1.358,.205,z,1.07,.317,.861,.09,flax)
    round(j===2?1.135:.793,.412,z,j===2?1.52:.851,.246,.798,.087,flax,null,.027)
    round(.485,.77,z,.279,.705,.792,.104,flax,[.023,0,-.179],.065)
  }
  for(const [x,y,z,w,h,col,r,a] of [[.72,.798,1.183,.493,.54,'#7b8059',-.41,.12],[.88,.686,1.47,.43,.33,'#bc7146',-.55,-.12],[.744,.775,3.1,.542,.53,'#b56642',-.40,-.18],[.857,.726,2.796,.452,.425,'#f7ecdf',-.48,.29]]){
    round(x,y,z,.22,h,w,.076,{...linen,color:col},[a,.13,r],.069)
  }
  // Throw blanket with ribbing and loose fringes on the chaise.
  const throwMat={map:'throw',color:'#8a8262',rough:1,two:true}
  surface(34,30,(u,v)=>{
    const dr=Math.max(0,v-.64)
    return [1.173+.616*u+.019*Math.sin(6*v+4*u),.577-dr*1.24+.021*Math.sin(27*u+v*8),2.994+Math.min(.62,v*.951)+.038*Math.sin(8*u)+.04*Math.sin(dr*6)]
  },throwMat,true)
  const stone={color:'#ddc7a5',map:'stone',rough:.36}
  // Fluted coffee table, books and clay vessels.
  const cx=2.094,cz=1.98
  rod([cx,.01,cz],[cx,.344,cz],.304,walnut,.304,32)
  for(let i=0;i<34;i++){
    const a=i*PI/17,x=cx+.30*Math.cos(a),z=cz+.30*Math.sin(a)
    rod([x,.018,z],[x,.326,z],.019,wood,.019,6)
  }
  round(cx,.36,cz,.856,.095,1.12,.036,stone)
  horizontal(cx-.388,cx+.388,cz-.52,cz+.52,.408,stone,false,.039)
  function book(x,y,z,w,d,color,angle=0){
    for(const off of [0,.047])box(x,y+off,z,w,.007,d,color,[0,angle,0])
    box(x,y+.024,z,w-.008,.044,d-.009,'#e5d8bf',[0,angle,0])
  }
  book(2.112,.415,2.199,.344,.24,'#43372d',-.2);book(2.098,.469,2.19,.26,.174,'#ab805b',.04)
  function pot(x,y,z,r,h,col,flora=false){
    let shade=typeof col==='string'?{color:col,map:'plaster'}:col
    rod([x,y,z],[x,y+h,z],r*.73,shade,r,19)
    rod([x,y+h+.003,z],[x,y+h+.007,z],r*.9,'#433126',r*.9,16)
    if(!flora)return
    for(let j=0;j<8;j++){
      const l=r*(1.9+rng()*1.3),ang=rng()*6.28
      const tip=[x+Math.cos(ang)*l,y+h+l*1.63,z+Math.sin(ang)*l]
      rod([x,y+h,z],tip,.003,'#725538',.001,4)
      for(let k=0;k<5;k++){
        const t=.4+k*.145
        ball(x+(tip[0]-x)*t,y+h+l*1.63*t,z+(tip[2]-z)*t,r*.31,r*.52,r*.10,'#6b7951',[rng(),ang+k,-.85],5)
      }
    }
  }
  ball(2.096,.523,1.784,.119,.142,.119,'#765240')
  pot(2.096,.592,1.784,.064,.104,'#91654a',true)
  pot(1.884,.412,1.911,.051,.075,ivory)
  function plant(x,z,h,r){
    const b=h*.255
    pot(x,0,z,r,b,stone)
    for(let i=0;i<6;i++){
      const a=i*2.4, len=h*(.42+.56*rng()),dx=Math.sin(a)*h*.164,dz=Math.cos(a)*h*.147
      rod([x,b*.75,z],[x+dx,len,z+dz],r*.039,'#50442d',.004,5)
      for(let j=0;j<7;j++){
        const f=.42+.081*j,s=j*2.42+a
        const u=x+dx*f,v=z+dz*f,y=b*.75+(len-b*.75)*f
        const q=.13*h*(.6+.4*rng())
        const col=['#456132','#698036','#34593a','#72863a','#4c743e'][Math.floor(rng()*5)]
        surface(4,3,(t,k)=>{
          const l=q*t,across=q*(k-.5)*.55*Math.sin(3.14159*t)
          return [u+Math.cos(s)*l-Math.sin(s)*across,y+q*(.36*Math.sin(t*PI)-.18*t)+across*.6,v+Math.sin(s)*l+Math.cos(s)*across]
        },{color:col,two:true})
      }
    }
  }
  plant(.48,.39,1.89,.233);plant(4.36,.45,1.24,.207)
  plant(.276,stop+.29,1.52,.195);plant(4.47,stop+.29,1.2,.19)
  // Wall-mounted media joinery with stone, timber battens and warm brass.
  face(4.774,.892,4.774,3.56,.14,2.56,{...stone,color:'#e4d6c0'},.13)
  box(4.554,.386,2.21,.486,.36,2.398,wood,null,.125)
  for(let j=0;j<4;j++)box(4.299,.386,1.312+j*.6,.046,.342,.591,walnut,null,.157)
  box(4.531,.582,2.21,.554,.045,2.434,stone,null,.16)
  for(let i=0;i<11;i++)box(4.735,1.46,3.47+i*.068,.11,2.92,.048,wood)
  box(4.73,1.464,2.113,.101,1.035,1.834,'#1c1a19')
  face(4.676,1.226,4.676,2.999,.968,.995,{color:'#393b3c',map:'screen',rough:.13,metal:.34})
  box(4.433,.652,2.12,.142,.081,1.12,'#3f3b36')
  pot(4.51,.605,3.156,.094,.207,'#5c453b',true)
  book(4.497,.612,1.228,.24,.269,'#85472e')
  box(2.11,.438,4.348,1.74,.876,.28,wood,null,.174)
  box(2.11,.91,4.337,1.78,.074,.329,stone)
  ball(1.73,1.102,4.30,.141,.18,.144,'#4c5436')
  pot(2.556,.959,4.352,.092,.205,ivory,true)
  function painting(x,z,w,h,y,north){
    box(x,y,z,w+.058,h+.058,.058,walnut)
    const dz=north?.034:-.034
    face(x+(north?-1:1)*w/2,z+dz,x+(north?1:-1)*w/2,z+dz,y-h/2,h,{map:'art',color:'#fff8e9'},.16)
  }
  painting(2.12,4.426,1.26,1.141,1.849,false)
  painting(2.158,.068,.507,.927,1.539,true)
  // Rice-paper pendant and reading lamp.
  for(const [x,z,h,r] of [[1.895,1.692,2.237,.35],[2.422,1.708,2.372,.163],[2.4,1.133,2.092,.126]]){
    rod([x,H,z],[x,h,z],.008,frame)
    rod([x,h,z],[x,h+r*.72+.043,z],.048,brass)
    ball(x,h,z,r,r*.72,r,{color:'#fbe6bc',map:'paper',power:.49},null,24)
  }
  rod([.456,0,4.09],[.456,.057,4.09],.211,stone,.211,22)
  rod([.456,.041,4.09],[.456,1.67,4.09],.017,brass)
  rod([.456,1.385,4.09],[.456,1.786,4.09],.294,{...linen,power:.65},.191,24)
  return out
}
