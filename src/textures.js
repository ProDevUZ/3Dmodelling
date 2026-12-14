// All surfaces are drawn locally once. The textures never contain a rendered
// building or camera frame, so changing the viewpoint preserves parallax.
export function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function paint(w,h,fn){
  const image=document.createElement('canvas')
  image.width=w; image.height=h
  fn(image.getContext('2d'),w,h)
  return image
}
export function gradient(g,x,y,x1,y1,...colors){
  const fill=g.createLinearGradient(x,y,x1,y1)
  colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c))
  return fill
}
// Keep small copies of repeatedly drawn transparent plants for
// inexpensive minification during orbit, especially without GPU acceleration.
export function plantMap(seed,bush=false){
  const image=tree(seed,bush)
  const smaller=(width)=>paint(width,Math.round(width*image.height/image.width),(g,w,h)=>{
    g.imageSmoothingQuality='high'
    g.drawImage(image,0,0,w,h)
  })
  image.small=smaller(56)
  image.medium=smaller(174)
  return image
}
function grain(g,w,h,r,amount){
  const data=g.getImageData(0,0,w,h)
  for(let i=0;i<data.data.length;i+=4){
    const delta=(r()-.5)*amount
    for(let j=0;j<3;j++)data.data[i+j]+=delta
  }
  g.putImageData(data,0,0)
}
export function cloudMap(){
  const r=random(38)
  const size=256
  const noise=Float32Array.from({length:size*size},r)
  const point=(x,y)=>noise[(x%size)+(y%size)*size]
  const sample=(x,y)=>{
    const i=Math.floor(x),j=Math.floor(y)
    let a=x-i,b=y-j
    a=a*a*(3-2*a);b=b*b*(3-2*b)
    return (point(i,j)*(1-a)+point(i+1,j)*a)*(1-b)+(point(i,j+1)*(1-a)+point(i+1,j+1)*a)*b
  }
  return paint(1024,400,(g,w,h)=>{
    const im=g.createImageData(w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      let f=0
      for(let k=1;k<=64;k*=2)f+=sample(x*k/128, (y+10)*k/45)/Math.pow(k,.77)
      const i=(y*w+x)*4
      im.data[i]=im.data[i+1]=im.data[i+2]=255
      im.data[i+3]=Math.max(0,Math.min(1,(f-.99)*2.45))*164*(.46+.54*y/h)*Math.min(1,x/90,(w-x)/90)
    }
    g.putImageData(im,0,0)
  })
}

export function tree(seed,bush=false){
  const r=random(seed)
  return paint(bush?240:470,bush?165:570,(g,w,h)=>{
    const leafColors=['#112c22','#203f27','#2b4b2a','#385d2e','#487032','#5c8138','#789745','#95ab4c','#aebb5c','#cbd376']
    if(seed%3===1)leafColors.splice(3,7,'#325937','#3f6a40','#4c7842','#628c55','#81a363','#99b468','#b7c97e')
    if(seed%3===2)leafColors.splice(3,7,'#3c5821','#567126','#698238','#859246','#a3ae55','#c1bd60','#cdd078')
    const branch=(x1,y1,x2,y2,d)=>{
      g.beginPath()
      g.moveTo(x1-d,y1);g.lineTo(x1+d,y1);g.lineTo(x2+d*.3,y2);g.lineTo(x2-d*.3,y2)
      g.fillStyle=gradient(g,x1-d,0,x1+d,0,'#8d7350','#494539','#2b2a20')
      g.fill()
    }
    if(!bush)branch(w*.50,h,w*.49,h*.46,9)
    const blobs=[]
    for(let i=0;i<(bush?52:128);i++){
      const a=r()*Math.PI*2,t=Math.sqrt(r()),scale=bush?.42:1
      const x=w*(.5+Math.cos(a)*t*.39),y=h*((bush?.57:.395)+Math.sin(a)*t*(bush?.396:.296))
      const radius=(23+r()*37)*scale
      blobs.push([x,y,radius,Math.cos(a)*t,Math.sin(a)*t])
      if(!bush){
        const x1=w*.5+(x-w*.5)*.42, y1=h*(.54+r()*.15)
        branch(w*.5,h*(.64+r()*.19),x1,y1,1+r()*2)
        branch(x1,y1,x,y,1.4)
      }
    }
    for(const [x,y,rad] of blobs){
      g.fillStyle=leafColors[1]
      g.beginPath();g.arc(x,y,rad*.58,0,Math.PI*2);g.fill()
    }
    blobs.sort((a,b)=>b[1]-a[1])
    for(const [x,y,rad,fx,fy] of blobs){
      const base=(bush?3.36:2.76)-fx*1.6-fy*2.3+r()*2
      const count=bush?90:190
      for(let i=0;i<count;i++){
        const angle=r()*6.283,t=Math.sqrt(r())
        const dx=Math.cos(angle)*t,dy=Math.sin(angle)*t
        let col=base-1.9*dy-1.6*dx+(r()-.5)*3
        const lx=x+dx*rad,ly=y+dy*rad
        g.fillStyle=leafColors[Math.max(0,Math.min(9,Math.round(col)))]
        g.beginPath()
        g.ellipse(lx,ly,1+r()*rad*.15,.8+r()*rad*.08,angle+r(),0,6.283);g.fill()
        if(!bush&&i%2===0){
          g.fillRect(lx+4,ly-4,2,3)
          g.fillRect(lx-6,ly+4,3,2)
        }
      }
    }
  })
}
export function skyline(trees){
  const r=random(804)
  return paint(3200,410,(g,w,h)=>{
    for(let layer=0;layer<3;layer++){
      let x=0
      while(x<w){
        let width=14+r()*64,height=40+r()*94+(r()>.88?52:0)
        let y=270-height+layer*22
        g.fillStyle=['#c2d1df','#aecee1','#9faeb5'][layer]
        g.fillRect(x,y,width,h-y)
        g.fillRect(x+5,y-5,width*.45,8)
        g.fillStyle=['#d6e1e7','#dddedd','#deded6'][layer]
        g.fillRect(x,y,width*.65,h-y)
        for(let i=4;i<width-2;i+=7){
          g.fillStyle=i<width*.65?'#9cabb3':'#798e99'
          for(let j=7;j<height;j+=10)g.fillRect(x+i,y+j,3,5)
        }
        x+=width+1+r()*15
      }
    }
    for(let i=0;i<170;i++){
      const height=47+r()*105
      g.drawImage(trees[i%trees.length],r()*w,335-height,height*.95,height*1.27)
    }
    g.fillStyle='#e4ecf1a8';g.fillRect(0,0,w,h)
    g.globalCompositeOperation='destination-in'
    g.fillStyle=gradient(g,0,0,0,135,'transparent','#fff','#fff');g.fillRect(0,0,w,h)
    g.fillStyle=gradient(g,0,0,w,0,'transparent','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','transparent')
    g.fillRect(0,0,w,h)
  })
}
export function wallTexture(seed,wide,side,entry=false){
  const r=random(seed), w=wide?1280:850,h=184
  return paint(w,h,g=>{
    const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)}
    const wood=(x,width)=>{
      rect(x,0,width,h,'#653f28')
      for(let i=x;i<x+width-1;i+=5.8){
        rect(i,0,4.3,h,gradient(g,i,0,i+4.3,0,'#906343',r()>.5?'#e4a56e':'#c38956','#bb8151'))
      }
    }
    const windows=(x,width,count)=>{
      rect(x,0,width,h,'#20252a')
      const s=(width-5)/count
      for(let i=0;i<count;i++){
        const a=x+4+s*i,tone=r()
        let fill=gradient(g,a,0,a+30,h,tone<.3?'#132630':'#17222b',tone<.3?'#526e80':'#30424d','#92a6ae')
        rect(a,5,s-4,h-10,fill)
        if(r()<.74){
          const cw=s*(.12+r()*.75)
          const left=a+(r()>.49?0:s-4-cw)
          rect(left,4,cw,h-10,'#cdc8b999')
          for(let i=0;i<cw-2;i+=4){
            rect(left+i,4,1.9,h-10,r()>.5?'#fff7e024':'#1b1b2628')
          }
        }
        rect(a+1,6,1,h-12,'#efebd763')
        rect(a+1,6,s-5,2,'#191d20')
        rect(a,h-13,s-4,6,'#212930aa')
        if(i%3===1)rect(a+2,6,s-6,h-15,'#bedbe52d')
        if(tone>.88){
          rect(a,5,s-4,h-10,'#ddb05c57')
          rect(a+9,37,s*.57,2,'#fff3b4b8')
        }
      }
      rect(x,0,width,7,'#14191c')
      rect(x,0,width,h,gradient(g,0,0,0,h,'#1119219f','#0e141840','#fadea40d','#30302c17'))
    }
    const stone=(x,width)=>{
      rect(x,0,width,h,gradient(g,x,0,x+width,0,'#aba398','#e9dfd0','#ddd5c7'))
      for(let i=0;i<3;i++)rect(x,60*i,width,1,'#534e4538')
    }
    rect(0,0,w,h,'#26282a')
    windows(0,w,wide?19:14)
    if(wide){
      wood(232,74);wood(977,74)
      windows(315,646,10)
      stone(530,220);wood(540,200)
      if(entry){
        rect(467,0,346,h,'#23262a')
        windows(486,23*13,5)
        rect(460,0,360,45,'#1e2526')
        g.font='500 25px Arial';g.fillStyle='#fff0d2';g.textAlign='center'
        g.fillText('A Y V O N',640,33)
      }else{
        windows(582,116,2)
      }
    }else{
      stone(205,440);wood(246,358)
      windows(272,306,5)
    }
    rect(0,0,w,h,gradient(g,0,0,0,85,'#141613d2','#10181855','transparent'))
    if(!side){
      g.fillStyle='#10172045';g.beginPath();g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w,49);g.lineTo(0,63);g.fill()
    }else rect(0,0,w,h,'#101e3444')
    grain(g,w,h,r,13)
  })
}

export function cladding(seed,shade,wood=false){
  const r=random(seed)
  return paint(144,270,(g,w,h)=>{
    g.fillStyle=wood?'#352820':shade?'#afa99f':'#dfd6c5';g.fillRect(0,0,w,h)
    if(wood){
      for(let i=0;i<w;i+=12){
        g.fillStyle=gradient(g,i,0,i+9,0,...(shade?['#825b41','#a97a58','#88583b']:['#ba7c4c','#f0b87c','#ab6d43']))
        g.fillRect(i,0,9,h)
      }
    }else{
      g.fillStyle=gradient(g,0,0,w,0,...(shade?['#aaa79f','#c2bdb4']:['#ecdcc3','#fff3da']))
      g.fillRect(0,0,w,h)
      g.fillStyle='#4d443434';for(let i=0;i<3;i++)g.fillRect(0,i*90,w,1.3)
    }
    g.fillStyle=gradient(g,0,0,0,93,'#1a16124f','transparent')
    g.fillRect(0,0,w,96)
    grain(g,w,h,r,wood?17:14)
  })
}
