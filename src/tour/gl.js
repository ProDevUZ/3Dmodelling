import {WebGLRenderer, Scene, Color, AmbientLight, DirectionalLight, Mesh, MeshStandardMaterial, MeshBasicMaterial, Fog, DoubleSide, FrontSide, CanvasTexture, RepeatWrapping, SRGBColorSpace} from 'three'
export function gpu(canvas,gl,batches) {
  const renderer=new WebGLRenderer({canvas,context:gl,antialias:true,alpha:false})
  const scene=new Scene(),textures=new Map()
  scene.background=new Color('#cae6f9')
  scene.fog=new Fog('#d4dfea',4,146)
  // Diffuse light already contains the visibility of the sun and sky,
  // so a neutral fill restores it. A weak raking light resolves highlights.
  scene.add(new AmbientLight(0xffffff,Math.PI))
  const sun=new DirectionalLight('#fff0dd',.275)
  sun.position.set(-5.4,3.95,-1.4);scene.add(sun)
  for(const {geo,spec:m,texture:t} of batches){
    if(t&&!textures.has(t)){
      const tex=new CanvasTexture(t.canvas)
      tex.colorSpace=SRGBColorSpace;tex.wrapS=tex.wrapT=RepeatWrapping
      tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
      textures.set(t,tex)
    }
    const opts={map:textures.get(t)||null,side:m.two?DoubleSide:FrontSide,
      transparent:!!m.alpha,opacity:m.alpha??1,depthWrite:!m.alpha,vertexColors:true,
      alphaTest:m.cut?.45:0,fog:!m.sky}
    const mat=m.sky||m.cut?new MeshBasicMaterial(opts):new MeshStandardMaterial({
      ...opts,roughness:m.rough??.76,metalness:(m.metal??.014)*.49,
      ...(t&&['boucle','flax','timber','atlas','parquet','stone','plaster','suzani'].includes(m.map)?{bumpMap:textures.get(t),bumpScale:m.map==='boucle'?.003:.0016}:{})
    })
    const mesh=new Mesh(geo,mat)
    mesh.matrixAutoUpdate=false;mesh.renderOrder=m.map==='shade'?1:m.alpha?2:0
    scene.add(mesh)
  }
  return {
    refresh(tint,k){
      scene.fog.color.setRGB(...tint.map(x=>x/255),SRGBColorSpace)
      scene.background.copy(scene.fog.color)
      sun.intensity=[.275,.22,.08][k]
      sun.color.set(['#fff0dd','#ffb377','#ffd0aa'][k])
      for(const [map,texture] of textures)if(map.setTime)texture.needsUpdate=true
    },
    render(camera,w,h){
      if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
      renderer.render(scene,camera)
    },
    dispose(){scene.traverse(m=>m.material?.dispose());textures.forEach(t=>t.dispose());renderer.dispose()}
  }
}
