// Software triangle rasterizer for the optional Canvas route. It consumes
// the same THREE geometry, camera matrices, material maps and light cache.
// Perspective-correct UVs, near-plane clipping and a per-pixel Z buffer.
const srgb=x=>255*(x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055)
const near=.035
export function software(canvas,batches) {
  const ctx=canvas.getContext('2d',{alpha:false})
  if(!ctx)throw Error('Canvas mavjud emas')
  let w,h,buf,pix,depth,fx,fy
  let fog=[212,223,234]
  function refresh(tint){
    fog=tint
    for(const b of batches){
      const {position:p,uv,color:c}=b.geo.attributes
      b.v??=new Float32Array((p.count+3)*10)
      for(let i=0;i<p.count;i++){
        const j=i*10
        b.v[j+3]=uv.getX(i)
        b.v[j+4]=uv.getY(i)
        b.v[j+5]=srgb(c.getX(i))
        b.v[j+6]=srgb(c.getY(i))
        b.v[j+7]=srgb(c.getZ(i))
      }
    }
  }
  refresh(fog)
  // Positions in v are camera x, y, forward depth, paired UVs,
  // RGB irradiance, followed by projected pixel positions.
  let v,tex,size,alpha,cut,two,sky
  function tri(a,b,c){
    const ax=v[a+8],ay=v[a+9],bx=v[b+8],by=v[b+9],cx=v[c+8],cy=v[c+9]
    const abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay
    const area=abx*acy-aby*acx
    if((!two&&area>0)||Math.abs(area)<.001)return
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.max(ax,bx,cx)|0)
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.max(ay,by,cy)|0)
    if(x0>x1||y0>y1)return
    const ub=acy/area,vb=-acx/area,uc=-aby/area,vc=abx/area
    const ia=1/v[a+2],ib=1/v[b+2],ic=1/v[c+2]
    for(let y=y0;y<=y1;y++){
      let pb=ub*(x0-ax)+vb*(y-ay),pc=uc*(x0-ax)+vc*(y-ay)
      for(let x=x0,j=y*w+x0;x<=x1;++x,++j,pb+=ub,pc+=uc){
        if(pb<-.000002||pc<-.000002||pb+pc>1.000002)continue
        const A=(1-pb-pc)*ia,B=pb*ib,C=pc*ic,iz=A+B+C
        if(iz<=depth[j])continue
        let z=1/iz,k=0,o=alpha
        if(tex){
          const tx=(A*v[a+3]+B*v[b+3]+C*v[c+3])*z
          const ty=(A*v[a+4]+B*v[b+4]+C*v[c+4])*z
          k=4*((Math.floor(tx*size)&(size-1))+(Math.floor((1-ty)*size)&(size-1))*size)
          if(cut&&tex[k+3]<124)continue
          if(alpha)o*=tex[k+3]/255
        }
        const at=j*4
        if(!alpha)depth[j]=iz
        const haze=sky?0:Math.min(.96,Math.max(0,(z-12)*.0083))
        for(let i=0;i<3;i++){
          let col=(v[a+5+i]*A+v[b+5+i]*B+v[c+5+i]*C)*z
          if(tex)col*=tex[k+i]/255
          col+=(fog[i]-col)*haze
          pix[at+i]=alpha?pix[at+i]+(col-pix[at+i])*o:col
        }
      }
    }
  }
  const indices=new Int32Array(4)
  function clipped(a,b,c,k){
    let count=0,x=c
    for(let j=0;j<3;j++){
      const y=j===0?a:j===1?b:c
      if((v[x+2]>=near)!==(v[y+2]>=near)){
        const f=(near-v[x+2])/(v[y+2]-v[x+2])
        for(let l=0;l<8;l++)v[k+l]=v[x+l]+(v[y+l]-v[x+l])*f
        v[k+8]=w*.5+fx*v[k]/near;v[k+9]=h*.5-fy*v[k+1]/near
        indices[count++]=k;k+=10
      }
      if(v[y+2]>=near)indices[count++]=y
      x=y
    }
    if(count>=3)tri(indices[0],indices[1],indices[2])
    if(count===4)tri(indices[0],indices[2],indices[3])
  }
  function render(camera,W,H) {
    if(W!==w||H!==h){
      w=canvas.width=W;h=canvas.height=H
      buf=ctx.createImageData(w,h);pix=buf.data;depth=new Float32Array(w*h)
    }
    const m=camera.matrixWorldInverse.elements
    fx=camera.projectionMatrix.elements[0]*w*.5;fy=camera.projectionMatrix.elements[5]*h*.5
    new Uint32Array(pix.buffer).fill(0xff000000|fog[2]<<16|fog[1]<<8|fog[0]);depth.fill(0)
    for(const b of batches){
      v=b.v
      const {position,normal,color}=b.geo.attributes
      const p=position.array,n=normal.array,f=b.geo.index.array
      tex=b.texture?.pixels;size=b.texture?.size;alpha=b.spec.alpha||0;cut=b.spec.cut;two=b.spec.two;sky=b.spec.sky
      const gloss=b.spec.rough<.55?(.56-b.spec.rough)*64:0
      for(let i=0,j=0;i<p.length;i+=3,j+=10){
        const x=p[i],y=p[i+1],z=p[i+2]
        const d=-(x*m[2]+y*m[6]+z*m[10]+m[14])
        v[j]=x*m[0]+y*m[4]+z*m[8]+m[12];v[j+1]=x*m[1]+y*m[5]+z*m[9]+m[13];v[j+2]=d
        if(d<near)continue
        v[j+8]=w*.5+fx*v[j]/d;v[j+9]=h*.5-fy*v[j+1]/d
        if(b.spec.sky)continue

        if(gloss){
          const vx=camera.position.x-x,vy=camera.position.y-y,vz=camera.position.z-z
          const cos=Math.abs(vx*n[i]+vy*n[i+1]+vz*n[i+2])/Math.sqrt(vx*vx+vy*vy+vz*vz)
          const s=gloss*(1-cos)**3
          for(let k=0;k<3;k++)v[j+5+k]=srgb(color.array[i+k])+s
        }

      }
      for(let i=0;i<f.length;i+=3){
        const a=f[i]*10,l=f[i+1]*10,c=f[i+2]*10
        if(v[a+2]<near||v[l+2]<near||v[c+2]<near){
          if(v[a+2]>=near||v[l+2]>=near||v[c+2]>=near)clipped(a,l,c,position.count*10)
        }else tri(a,l,c)
      }
    }
    ctx.putImageData(buf,0,0)
  }
  return {render,refresh,dispose(){}}
}
