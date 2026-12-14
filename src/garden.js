import {plantMap as tree,skyline,random,gradient,cloudMap} from './textures.js'

export function garden(){
  const rng=random(221)
  const trees=[tree(8),tree(80),tree(25),tree(36)]
  const hedge=[tree(230,true),tree(336,true)]
  const clouds=cloudMap(), city=skyline(trees)
  const row=[]
  const plant=(x,z,h,w=h*.8,low=false)=>{
    const tex=low?hedge:trees
    row.push({x,z,h,w,image:tex[Math.floor(rng()*tex.length)],low})
  }
  for(let i=0;i<200;i++){
    const ang=i*2.4,rad=38+rng()*60
    plant(Math.cos(ang)*rad,Math.sin(ang)*rad,4+rng()*12)
  }
  for(const side of [-1,1]){
    for(let i=-3;i<=3;i++){
      const x=side*(18+rng()*2),h=5+rng()*5
      if(i)plant(x,i*5.05,h)
      else rng()
      if(i!==0)plant(i*7,side*(29.5+rng()*3),4.5+rng()*6.2)
    }
    for(let i=-9;i<=9;i++){
      plant(side*13.6,1.2*i,.9+rng()*.6,1.85,true)
      if(Math.abs(i)>2)plant(1.2*i,side*10.4,.88+rng()*.55,1.75,true)
    }
    for(const z of [-13,-6,6,13])plant(15*side,z,4.6+rng()*2.8)
    for(const x of [-10,-5,5,10])plant(x,side*13.7,3.5+rng()*2)
    for(let i=-24;i<25;i++){
      if(Math.abs(i)>3 && Math.abs(i)<=22)plant(i,side*15.6,.85+rng()*.6,1.9,true)
      if(Math.abs(i)>3 && Math.abs(i)<16)plant(side*22.6,i,.9+rng()*.5,1.9,true)
    }
  }
  let foreground,density=1
  function drawPlant(ctx,p){
    const pixels=p.sw*density
    const texture=pixels<52?p.image.small:pixels<162?p.image.medium:p.image
    ctx.drawImage(texture,p.sx-p.sw/2,p.sy-p.sh,p.sw,p.sh)
  }
  function backdrop(ctx,camera,w,h,projection,az,pitch){
    const {point,focal}=projection
    density=ctx.getTransform().a
    const horizon=h*.5-Math.tan(pitch)*focal
    const skyY=Math.max(horizon,h*.25)
    ctx.fillStyle=gradient(ctx,w*.4,-h*.13,w*.56,skyY,'#86b8e2','#b1d3ef','#d4e7f6','#f8f8f3')
    ctx.fillRect(0,0,w,h)
    const wrap=(image,scale,y,height)=>{
      const x=((az*focal)%scale+scale)%scale
      for(let left=x-scale;left<w;left+=scale)ctx.drawImage(image,left,y,scale+.5,height)
    }
    ctx.globalAlpha=.7
    wrap(clouds,focal*1.17,skyY-focal*.64,focal*.645)
    ctx.globalAlpha=1
    ctx.fillStyle=gradient(ctx,0,horizon+focal*.12,0,Math.max(h,horizon+focal*.16),'#b4c3ab','#99ac81','#749452')
    ctx.fillRect(0,horizon,w,Math.max(0,h-horizon))
    wrap(city,focal*1.77,horizon-focal*.108,focal*.233)
    ctx.fillStyle=gradient(ctx,0,horizon+focal*.03,0,horizon+focal*.122,'#c3d7cd00','#c9d7c9','#b4c3ab')
    ctx.fillRect(0,horizon+focal*.03,w,focal*.096)
    // Clip pavement at the near plane before projecting into screen space.
    const quad=(x,z,x2,z2,col,y=-.12)=>{
      let points=[[x,z],[x,z2],[x2,z2],[x2,z]]
      const coords=[]
      for(let i=0;i<4;i++){
        const a=points[i],b=points[(i+1)%4]
        const za=projection.depth(a[0],y,a[1]),zb=projection.depth(b[0],y,b[1])
        if(za>1)coords.push(a)
        if((za>1)!==(zb>1)){
          let t=(1-za)/(zb-za)
          coords.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
        }
      }
      if(coords.length<3)return
      ctx.beginPath()
      for(const [px,pz] of coords){
        const p=point(px,y,pz);ctx.lineTo(p.x,p.y)
      }
      ctx.closePath();ctx.fillStyle=col;ctx.fill()
    }
    quad(-42,-42,42,42,'#8fa869')
    quad(-42,29,42,30.6,'#d6d4c9')
    quad(-42,-29,42,-30.6,'#d6d4c9')
    for(let d of [-1,1]){
      quad(-42,19*d,42,29*d,'#878b89')
      quad(24*d,-42,33*d,42,'#7b7e7b')
      quad(23.3*d,-40,24*d,40,'#dedad0')
      quad(-23.5,18.45*d,23.5,19*d,'#f1ede5')
      for(let i=-6;i<6;i++){
        quad(i*6,24*d,i*6+2.75,24*d+.12,'#e1dfda')
        quad(28.35*d,i*6,28.35*d+.12,i*6+2.75,'#d0d1cf')
      }
    }
    quad(-23.5,-18.7,23.5,18.7,'#c1c2b8')
    quad(-22.6,-15.75,22.6,15.75,'#f2ece1')
    quad(-22.25,-15.5,22.25,15.5,'#728d47')
    quad(-13,-9.8,13,9.8,'#d5d1c8')
    quad(-3,-18.8,3,18.8,'#d7d5cf')
    quad(-24,-3,24,3,'#cecdc5')
    for(let i=-18;i<=18;i++)quad(-3,i,3,i+.023,'#aaa9a2')
    quad(-11.8,-8.75,11.8,8.75,'#e0dbcf')
    for(let j=0;j<4;j++)quad(-3.2,-10+j*.32,3.2,10-j*.32,j%2?'#e8e1d7':'#bcb8b1',-.01+j*.028)
    quad(-12,-8.5,17,8.6,'#28302c4d')
    foreground=[]
    const queue=[]
    for(const p of row){
      const depth=projection.depth(p.x,0,p.z)
      if(depth<8)continue
      const pos=point(p.x,-.1,p.z),s=focal/depth
      const sh=p.h*s,sw=p.w*s
      if(pos.x+sw*.5<0||pos.x-sw*.5>w||pos.y-sh>h||pos.y<0) continue
      const distance=Math.hypot(p.x,p.z)
      const front=(Math.abs(p.x)>11.6 && Math.sign(p.x)*camera.position.x>11.6) ||
        (Math.abs(p.z)>8.15 && Math.sign(p.z)*camera.position.z>8.15)
      // Keep a clear sightline to the entrance while orbiting through the park.
      const edge=Math.min(1,Math.abs(pos.x/w-.5)*2.6)
      if(front && distance>25 && edge<=.82)continue
      let size=front&&!p.low?.36+.64*edge:1
      if(front&&distance>25)size*=.72*Math.min(1,(edge-.82)/.18,depth/32)
      const item={image:p.image,sx:pos.x,sy:pos.y,sw:sw*size,sh:sh*size,depth}
      ctx.fillStyle='#2737241c'
      ctx.beginPath();ctx.ellipse(pos.x+sw*.18,pos.y,sw*.65,sw*.095,-.12,0,Math.PI*2);ctx.fill()
      if(front)foreground.push(item)
      else queue.push(item)
    }
    queue.sort((a,b)=>b.depth-a.depth)
    for(const p of queue){
      ctx.globalAlpha=Math.min(1,Math.max(.18,1-(p.depth-projection.distance-1)*.014))
      drawPlant(ctx,p)
    }
    ctx.globalAlpha=1
  }
  const front=ctx=>{
    foreground.sort((a,b)=>b.depth-a.depth)
    for(const p of foreground)drawPlant(ctx,p)
  }
  return {backdrop,front}
}
