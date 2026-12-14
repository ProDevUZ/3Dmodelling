import {kit,random} from './build.js'

// The original garden puts the north road at world z = -19 … -29.
// Translate it to apartment-local metres, without moving it with the camera.
export function neighborhood(p,data){
  const out=[],{box,ball,rod,surface}=kit(out),rnd=random(312)
  const Y=-p.level,front=-data.layout.halfDepth-p.stop
  const road=-24-front,cross=-28.5+data.layout.halfWidth
  const shade=(x,z,w,d,y=Y+.026)=>surface(1,1,(u,v)=>[x+w*(u-.5),y,z+d*(.5-v)],{color:'#ffffff',map:'shade',alpha:.63})
  const block=(x,y,z,w,h,d,m)=>box(x,Y+y,z,w,h,d,m)
  block(0,-.2,0,330,.19,330,{color:'#849452',map:'road',repeat:[80,80]})
  const pavement={color:'#c7bfab',map:'tile',repeat:[72,3]}
  const asphalt={color:'#646769',map:'road',repeat:[15,1]}
  for(const dir of [1,-1]){
    block(0,.02,road+dir*6.74,250,.12,3.54,pavement)
    block(0,.087,road+dir*5,250,.17,.2,'#efe4d4')
    block(cross+dir*6.36,.021,0,3.49,.13,185,{...pavement,repeat:[3,64]})
    block(cross+dir*4.67,.07,0,.15,.14,194,'#dbd0ba')
  }
  block(0,.045,road,260,.106,9.9,asphalt)
  block(cross,.046,0,9.26,.11,230,{...asphalt,repeat:[1,14]})
  block(cross,.114,road,10.6,.13,10.6,'#676968')
  for(let i=-19;i<=17;i++){
    const x=cross+i*4.96
    if(Math.abs(i)>1){
      block(x,.11,road,2.62,.02,.105,'#ece1c2')
      block(cross,.108,road+i*5,.094,.01,2.4,'#ece1c2')
    }
  }
  for(let j=0;j<12;j++)block(cross+6.45,.108,road-4.4+j*.8,2.115,.015,.365,'#dddccf')
  for(let j=0;j<15;j++){
    const x=20-j*7.35
    if(Math.abs(x-cross)<6.4)continue
    rod([x,Y+.06,road+5.41],[x,Y+5.36,road+5.41],.083,'#414646',.045)
    block(x,5.29,road+4.93,.09,.079,1.13,'#363d41')
    block(x,5.28,road+4.43,.27,.14,.46,'#434344')
  }
  function auto(x,z,color){
    const y=Y+.137
    shade(x,z,6.7,3.25,y)
    box(x,y+.514,z,4.32,.54,1.80,color)
    box(x,y+.8,z,4.19,.093,1.76,color)
    box(x,y+.23,z,4.24,.106,1.75,'#262a29')
    for(const sign of [-1,1]){
      box(x+sign*1.46,y+1.04,z,.717,.075,1.66,'#374554',[0,0,-sign*.79])
      for(const side of [-1,1])box(x+sign*1.46,y+1.04,z+side*.831,.724,.085,.048,color,[0,0,-sign*.79])
      box(x+sign*2.17,y+.397,z,.05,.148,.482,'#eae3da')
    }
    box(x,y+1.064,z,2.395,.50,1.647,'#384753')
    box(x,y+1.326,z,2.38,.089,1.643,color)
    for(const i of [-1,1]){
      box(x+.08,y+1.1,z+i*.85,.112,.58,.04,color)
      for(const j of [-1,1]){
        rod([x+j*1.386,y+.372,z+i*.76],[x+j*1.386,y+.372,z+i*.943],.353,'#292825',.353,11)
        rod([x+j*1.386,y+.372,z+i*.944],[x+j*1.386,y+.372,z+i*.955],.209,'#bac1be')
        box(x+j*2.17,y+.51,z+i*.56,.04,.21,.47,(j>0)===(z>road)?'#eee7ce':'#9f4429')
      }
    }
  }
  for(const [x,d,c] of [[-4,2.64,'#f5eee5'],[8,2.14,'#315556'],[19,-2.18,'#bfc4cb'],[-6,-3.05,'#955d42'],[-33,-2.4,'#dad5ca'],[-41,2.66,'#9d9da2']])auto(x,road+d,c)
  // Plant clumps are distributed in three dimensions around branching trunks.
  // Their cutout leaves share the existing facade's procedural tree texture.
  function tree(x,z,h){
    const foliage={map:'leaves',color:['#fffce8','#ebfadc','#f1efac','#bcdbb8'][Math.floor(rnd()*4)],cut:true,two:true}
    shade(x+1.55,z+.36,h*1.39,h*.87,Y+.145)
    rod([x,Y,z],[x+.087,Y+h*.754,z],.021*h,'#6a543d',.054,7)
    for(let i=0;i<8;i++){
      const a=i*2.41,l=i===7?0:(.11+.125*rnd())*h
      const u=x+Math.cos(a)*l,v=z+Math.sin(a)*l,y=Y+h*(i===7?.874:.483+.295*rnd())
      rod([x,Y+h*.33,z],[u,y,v],.082,'#66503b',.035,5)
      const w=h*(.42+.104*rnd())
      for(const b of [a,a+1.57]){
        surface(3,2,(s,t)=>[u+w*(s-.5)*Math.cos(b),y+w*.75*(t-.5)+.12*Math.sin(s*3),v+w*(s-.5)*Math.sin(b)+.21*Math.sin(t*3.14)],foliage)
      }
    }
  }
  for(const [z,scale] of [[road-8.56,10],[road+8.4,6.0],[road-14,7]]){
    for(let x=-52;x<42;x+=6.4){
      if(Math.abs(x-cross)>5)tree(x+rnd(),z+.9*rnd(),scale*(.72+.51*rnd()))
    }
  }
  for(let i=0;i<8;i++)tree(cross+8.34,road-22-i*5,8+rnd()*4)
  for(let i=0;i<5;i++)tree(-8,i*4,6+rnd()*4)
  const tones=['#d1c0ae','#ddd4bf','#cdb59c','#f2e9da','#c7bbab','#e6d7c2']
  function building(x,z,w,d,f,detail){
    const h=f*3.23,tone=tones[Math.floor(rnd()*tones.length)]
    const tile={color:tone,map:'windows',repeat:[Math.max(1,Math.round(w/12)),f/4]}
    block(x,h/2,z,w,h,d,tile)
    if(detail)for(const sign of [-1,1]){
      block(x+sign*(w*.5-.46),h/2,z,.87,h,d+.22,tone)
      block(x+sign*.234*w,h/2,z+d/2,.33,h,.46,tone)
    }
    block(x,h+.18,z,w+.46,.36,d+.47,tone)
    block(x,h+.53,z,w-.7,.42,d-.66,'#a49d90')
    block(x-.16*w,h+1.02,z,4,1.85,4,tone)
    if(!detail)return
    shade(x+3,z+3,w+18,d+14,Y+.041)
    const col=rnd()<.5?'#99694e':'#7c7974'
    for(let j of [-1,1]){
      const X=x+j*w*.37
      block(X,h*.5,z+d/2+.17,3.57,h,.55,col)
      block(X,h*.5,z+d/2+.461,2.78,h,.06,'#405259')
      for(let i=1;i<=f;i++){
        const y=i*3.23
        block(X,y-.02,z+d/2+.786,3.485,.212,1.08,tone)
        block(X,y+.54,z+d/2+1.26,3.45,.88,.053,'#677679')
        block(X,y+1.02,z+d/2+1.28,3.52,.062,.069,'#48413c')
      }
    }
    block(x,1.52,z+d/2+.073,w,2.91,.189,'#3c5154')
    for(let k=-w/2;k<w/2;k+=2.36)block(x+k,1.52,z+d/2+.19,.175,3.04,.09,tone)
    block(x,3.13,z+d/2+.27,w+.43,.236,1.65,tone)
    for(let y=6.46;y<h;y+=6.46)block(x,y,z+d/2+.055,w+.16,.215,.23,tone)
    for(let j=0;j<3;j++)block(x+1.62*j,h+1.11,z+2,1.238,1.151,1.532,'#d3cec0')
  }
  for(const [x,z,w,d,f] of [[-48,-42,20,13,5],[-1,-51,17,12,3],[21,-45,19,14,6],[44,-41,15,14,5],[-46,2,14,10,4],[55,4,18,13,5]])building(x,z,w,d,f,true)
  for(let i=0;i<32;i++){
    const a=i*2.4,l=96+rnd()*90
    building(l*Math.cos(a),-Math.abs(l*Math.sin(a)),10+rnd()*13,12+rnd()*11,4+Math.floor(rnd()*8),false)
  }
  // Two staggered tree lines and a lower, planted median.
  for(let k=0;k<18;k++){
    const x=-82+k*6.7
    if(Math.abs(x-cross)>5.1)tree(x,-32-rnd()*3,8+7*rnd())
  }
  for(let k=0;k<13;k++)tree(-25.63,-32-4*k,6+5*rnd())
  for(let k=0;k<10;k++)tree(-37.5-k*5.9,road-7.7,6.7+rnd()*3)
  for(let j=0;j<10;j++){
    const x=-51+7.37*j
    if(Math.abs(x-cross)<8)continue
    const z=road-6.32
    block(x,.316,z,5.8,.65,1.31,'#937e66')
    block(x,.695,z,5.92,.122,1.43,'#eee2c7')
    for(let i=-4;i<=4;i++)ball(x+i*.61,Y+.918,z,.53,.43,.61,i%2?'#738436':'#668048',null,6)
  }
  // Procedural sky canopy only. All land, roads and skyline are geometry.
  surface(52,12,(u,v)=>{
    const angle=Math.PI*2*u,t=v*1.44-.212,r=212*Math.cos(t)
    return [Math.cos(angle)*r,Math.sin(t)*212,Math.sin(angle)*r]
  },{color:'#ffffff',map:'sky',repeat:[4,1],two:true,sky:true})
  return out
}
