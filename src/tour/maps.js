import {tree,cloudMap} from '../textures.js'
import {random} from './build.js'

// Local, seeded material samples. Only the tour creates these canvases.
export function surfaces(mobile,software) {
  const cache={}
  const rand=random(58),{sin,cos,PI}=Math
  return function map(name) {
    if(!name)return null
    if(cache[name])return cache[name]
    const tex=document.createElement('canvas')
    const N=name==='parquet'||name==='rug'||name==='sky'?mobile?512:1024:name==='art'||name==='oak'||name==='windows'?512:256
    tex.width=tex.height=N
    const g=tex.getContext('2d',{willReadFrequently:true})
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
    const disk=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()}
    rect(0,0,N,N,'#ffffff')
    if(name==='art'){
      g.save();g.scale(N/512,N/512)
      rect(0,0,512,512,'#eee3ce')
      disk(344,162,81,'#b5582f')
      rect(80,68,89,336,'#d6aa79')
      const shape=(path,col)=>{g.fillStyle=col;g.fill(new Path2D(path))}
      shape('M0 322 Q125 314 213 248 Q350 155 512 242 V512H0Z','#cca378')
      shape('M0 235 C144 230 112 402 512 348 V512H0Z','#6b7660')
      shape('M91 512 Q240 302 512 298 V512Z','#283e33')
      g.strokeStyle='#f9edde';g.lineWidth=2
      for(let i=0;i<13;i++)g.stroke(new Path2D('M0 '+(275+i*9)+' Q252 '+(521+i*3)+' 512 '+(366+i*8)))
      g.restore()
    }else if(name==='windows'){
      rect(0,0,N,N,'#eedfca')
      for(let j=0;j<4;j++)for(let k=0;k<4;k++){
        const x=k*128,y=j*128
        rect(x,y,128,10,'#b5aca3');rect(x,y+12,128,12,'#d6c6b3')
        rect(x+15,y+26,94,86,'#786d60')
        rect(x+22,y+31,85,80,['#547088','#475965','#435867','#82919a','#788a94','#29404f'][Math.floor(rand()*6)])
        rect(x+22,y+31,rand()*29,78,'#c9c8be99');rect(x+61,y+30,4,80,'#373e42')
        rect(x+14,y+111,100,5,'#ffeedc')
      }
    }else if(name==='sky'){
      const grad=g.createLinearGradient(0,0,0,N);grad.addColorStop(0,'#679dc6');grad.addColorStop(.68,'#9dcaec');grad.addColorStop(.855,'#f5f7f4');grad.addColorStop(1,'#dee1d7')
      rect(0,0,N,N,grad)
      g.drawImage(cloudMap(),0,N*.41,N,N*.45)
    }else if(name==='leaves'){
      g.clearRect(0,0,N,N);g.drawImage(tree(49,true),0,0,N,N)
    }else if(name==='shade'){
      const gd=g.createRadialGradient(N/2,N/2,0,N/2,N/2,N*.5)
      gd.addColorStop(0,'#121807c3');gd.addColorStop(.57,'#20241085');gd.addColorStop(1,'#12180700')
      g.clearRect(0,0,N,N);rect(0,0,N,N,gd)
    }else if(name==='screen'){
      const gd=g.createLinearGradient(0,0,N,N)
      gd.addColorStop(0,'#355664');gd.addColorStop(.4,'#f4efdf');gd.addColorStop(.41,'#a4ada8');gd.addColorStop(.8,'#37404d')
      rect(0,0,N,N,gd)
    }else if(name==='oak'||name==='parquet'){
      const strips=name==='oak'?5:23,w=N/strips
      rect(0,0,N,N,'#80634a')
      for(let i=0;i<strips;i++)for(let j=-1;j<4;j++){
        const y=(j+(i%3)*.333)*N/3,x=i*w
        const light=207+rand()*46
        rect(x+.89,y+.68,w-1.08,N/3-.93,'rgb('+light+','+(light-rand()*11)+','+(light-rand()*16)+')')
        for(let k=0;k<100;k++){
          const u=x+rand()*w,v=y+rand()*N*.32
          const len=rand()*N*.25
          g.strokeStyle=rand()<.5?'#63351826':'#fffbd055'
          g.lineWidth=.25+rand()*.92;g.beginPath();g.moveTo(u,v)
          g.quadraticCurveTo(u+rand()*3-1.5,v+len*.55,u+.2,Math.min(v+len,y+N/3));g.stroke()
        }
      }
    }else if(name==='tile'){
      rect(0,0,256,256,'#a39484');rect(2,2,252,252,'#f5f1ef')
    }else if(name==='rug'){
      for(let i=0;i<6;i++){
        g.strokeStyle=['#a59373','#c5ad92','#f2e9e0'][i%3];g.lineWidth=N*.004
        const d=N*(.022+.009*i);g.strokeRect(d,d,N-d*2,N-d*2)
      }
      for(let j=0;j<18;j++)for(let k=0;k<14;k++){
        const x=N*(.099+k*.061),y=N*(.09+j*.048)
        g.strokeStyle=(k+j)%2?'#b7997466':'#9b866d44';g.lineWidth=N*.004;g.beginPath()
        g.moveTo(x-N*.025,y);g.lineTo(x,y-N*.02);g.lineTo(x+N*.025,y);g.lineTo(x,y+N*.02);g.closePath();g.stroke()
      }
    }
    const im=g.getImageData(0,0,N,N),pixels=im.data
    if(!['sky','shade','leaves'].includes(name)){
      const weave=['weave','throw','rug'].includes(name)
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){
        const k=(y*N+x)*4
        let t=(rand()-.5)*(weave?58:15)
        if(weave)t+=6*sin(x*PI*.5)+9*sin(y*PI*.5)
        if(name==='throw')t+=21*sin(x*.44)
        if(name==='paper')t+=18*cos(y*.79)
        if(name==='stone'||name==='plaster')t+=5*sin(x*.19+sin(y*.095))*cos(y*.13)
        if(name==='stone')t-=28*Math.pow((1+sin(.065*x+.112*y+sin(x*.12)+rand()*.46))*.5,19)+rand()*15
        if(name==='rug')t+=(rand()-.5)*35
        if(name==='road')t+=(rand()-.5)*38
        if(name==='weave')t-=14
        for(let c=0;c<3;c++)pixels[k+c]+=t
      }
      g.putImageData(im,0,0)
    }
    cache[name]=software?{pixels,size:N}:{canvas:tex,size:N}
    if(name==='sky'||name==='windows'){
      // Keep the same sky UVs and window positions in all three exposures.
      const target=cache[name],day=g.getImageData(0,0,N,N)
      let state=0
      target.setTime=k=>{
        if(k===state)return
        state=k
        g.putImageData(day,0,0)
        if(k===0){if(software)target.pixels=day.data;return}
        if(name==='sky'){
          const grad=g.createLinearGradient(0,0,0,N)
          const stops=k===1?['#3d526f','#937e93','#f19668','#ffdfae','#e59e79']:['#050c20','#122344','#203a65','#47527a','#3e445f']
          ;[0,.6,.775,.857,1].forEach((y,i)=>grad.addColorStop(y,stops[i]))
          rect(0,0,N,N,grad)
          g.globalAlpha=k===1?.18:.045
          g.drawImage(cloudMap(),0,N*.41,N,N*.45)
          g.globalAlpha=1
          const seed=random(718)
          if(k===2)for(let i=0;i<260;i++)disk(seed()*N,seed()*N*.77,seed()*.92,'#e7edff99')
        }else{
          g.globalCompositeOperation='multiply'
          rect(0,0,N,N,k===1?'#ffcca8':'#3c5177')
          g.globalCompositeOperation='source-over'
          const seed=random(11)
          for(let j=0;j<4;j++)for(let l=0;l<4;l++){
            const x=l*128,y=j*128,r=seed()
            if(r>(k===1?.19:.51))continue
            rect(x+22,y+31,85,80,r<.14?'#ffe5ab':'#eeab6e')
            rect(x+22,y+31,11+45*r,80,'#955e4377')
            rect(x+61,y+31,4,80,'#393849')
          }
        }
        if(software)target.pixels=g.getImageData(0,0,N,N).data
      }
    }
    return cache[name]
  }
}
