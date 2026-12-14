import {BoxGeometry,Mesh,MeshBasicMaterial,Scene,Group,Vector3,Sprite,SpriteMaterial} from 'three'
import {cladding,wallTexture,random,plantMap as tree} from './textures.js'

import {buildZones} from './zones.js'

export function buildResidence(data){
  const scene=new Scene(), zones=buildZones(data)
  const {halfWidth,halfDepth}=data.layout
  const geometry=new BoxGeometry(1,1,1)
  const surface=new MeshBasicMaterial()
  const foliage=new SpriteMaterial()
  const r=random(72)
  const height=data.floorHeight,roofY=height*data.floors
  const plants=[tree(27,true),tree(181,true),tree(116,true)]
  const surfaces=[0,1,2,3].map(f=>{
    const dim=f===1||f===2
    return {
      stone:cladding(f+7,dim),
      wood:cladding(f+2,dim,true),
      walls:Array.from({length:3},(_,i)=>wallTexture(13*f+i+4,f%2===0,dim)),
      lobby:f===0?wallTexture(31,true,false,true):null
    }
  })
  function addGroup(parent,y=0,angle=0){
    const group=new Group()
    group.position.y=y;group.rotation.y=angle;parent.add(group)
    return group
  }
  function box(parent,x,y,z,w,h,d,front,side=front,top=front,bottom=side,back=side){
    const mesh=new Mesh(geometry,surface)
    mesh.scale.set(w,h,d)
    mesh.position.set(x,y,z)
    mesh.userData.fills=[side,side,top,bottom,front,back]
    parent.add(mesh)
    return mesh
  }
  function shrub(parent,x,y,z,w,h){
    const sprite=new Sprite(foliage)
    sprite.position.set(x,y+h*.44,z)
    sprite.scale.set(w,h,1)
    sprite.userData.image=plants[Math.floor(r()*3)]
    parent.add(sprite)
  }
  const deck=(parent,y,h,extension=0)=>{
    const slab=box(parent,0,y,0,halfWidth*2+extension,h,halfDepth*2+extension,'#fff7e8','#c7c4bd','#e5dcd1','#79604c','#ded7ca')
    slab.userData.fills[1]='#e2dacb'
    return slab
  }
  function balustrade(parent,center,length,z,bottom,shadow){
    const posts=Math.ceil(length/1.45)
    box(parent,center,bottom+.5,z,length,1,.022,shadow?'glassShade':'glass','rgba(28,43,49,.55)','#74888d')
    box(parent,center,bottom+1.025,z,length+.05,.056,.073,'#34383a','#23272a','#545b5e')
    box(parent,center,bottom+.044,z,length,.075,.06,'#474644','#403e3a')
    for(let j=0;j<=posts;j++){
      box(parent,center-length*.5+j*length/posts,bottom+.5,z+.006,.033,1,.04,'#2b3234de','#25282add')
    }
  }
  const floors=[]
  const base=addGroup(scene)
  deck(base,-.13,.48,.32)
  deck(base,-.035,.21,.52)
  for(let i=0;i<data.floors;i++){
    const story=addGroup(scene,height*i)
    const slab=addGroup(story)
    deck(slab,.126,.355,.08)
    box(slab,0,.314,0,23.1,.04,16.22,'#ac9f8c','#847d75','#d8ceb9')
    const wall=box(story,0,(height+.25)*.5,0,20.36,height-.17,13.28,null)
    wall.userData.fills=[1,3,-1,-1,0,2].map(f=>f<0?'#938979':(i===0&&f===0?surfaces[f].lobby:surfaces[f].walls[(i+f)%3]))
    const facades=[]
    for(let f=0;f<4;f++){
      const face=addGroup(story,0,f*Math.PI*.5)
      const columns=addGroup(face), pots=addGroup(face),rails=addGroup(face)
      const wide=f%2===0,shade=f===1||f===2
      const ext=wide?halfWidth:halfDepth,depth=wide?halfDepth:halfWidth
      const stone=surfaces[f].stone,wood=surfaces[f].wood
      const returnCol=shade?'#62564d':'#907c67'
      const col=(x,w,mat,front=depth-.08)=>{
        const thick=front-depth+1.51
        box(columns,x,(height+.24)/2,front-thick/2,w,height-.19,thick,mat,returnCol,'#b8ad98','#6d604f')
      }
      if(wide){
        for(const sign of [-1,1]){
          col(sign*5.86,1.17,stone)
          col(sign*5.06,.39,shade?'#403c39':'#615349',depth-.26)
          col(sign*4.64,.53,wood,depth-.31)
          col(sign*9.95,.32,shade?'#544b41':'#846c54',depth-1.1)
          if(i>0){
            col(sign*1.56,.29,shade?'#65594a':'#95765c',depth-.68)
          }
        }
        if(i===0&&f===0){
          box(columns,0,3,depth-.16,7,.24,2.85,'#383e40','#202424','#716854')
          for(const sign of [-1,1])col(sign*3.25,.47,wood)
          // Two separate glazed doors beneath the existing portico.
          for(const {portal:[x1,x2]} of data.layout.entrances){
            const x=(x1+x2)/2
            box(columns,x,1.43,depth-.24,x2-x1,2.26,.11,'#242f30','#463f34')
            box(columns,x,1.43,depth-.16,x2-x1-.15,2.1,.07,'#72949b','#324044')
            box(columns,x,2.35,depth-.107,x2-x1-.13,.06,.07,'#243330')
            box(columns,x+.47,1.3,depth-.067,.065,.76,.075,'#e8dbc3')
          }
        }
      }else{
        for(const sign of [-1,1]){
          col(sign*3.42,1.34,stone,depth-.33)
          col(sign*2.26,.94,wood,depth-.44)
        }
      }
      if(i>0 || f!==0){
        for(const sign of [-1,1]){
          const boundary=wide?6.45:4.09
          const len=ext-boundary
          balustrade(rails,sign*(ext-len/2),len,depth-.07,.295,shade)
          if((r()>.21&&wide)||r()>.58){
            let cx=sign*(boundary+.87+r()*(len-1.9))
            const width=1.24+r()*.64
            box(pots,cx,.54,depth-.48,width,.5,.48,'#a79a89','#6b665b','#544d42')
            for(let p=0;p<5;p++)shrub(pots,cx+(p-2)*width*.2,.72,depth-.44,.84,.48+r()*.65)
          }
        }
        const mid=wide?4.38:1.78
        balustrade(rails,0,mid*2,depth-.36,.295,shade)
        if(i>0 && r()<.7){
          const x=(r()>.5?1:-1)*(mid-.73)
          box(pots,x,.59,depth-.95,.62,.6,.62,'#544a40','#443e3a','#332e29')
          shrub(pots,x,.78,depth-.95,1.12,.98+r()*.86)
        }
      }
      facades.push({face,columns,pots,rails,depth})
    }
    floors.push({slab,wall,facades})
  }
  const roof=addGroup(scene,roofY)
  deck(roof,.17,.44,.30)
  box(roof,0,.414,0,23.5,.056,16.6,'#655b51','#484541','#b4afa2')
  box(roof,0,.62,0,22.73,.4,15.96,'#ebdfcc','#aba69e','#f9f6ec')
  box(roof,-1.5,1.31,-1.45,7,1.27,5,surfaces[0].wood,'#777269','#dcd5c9')
  box(roof,-1.5,2,-1.45,7.3,.18,5.3,'#f7eee0','#a5a19a','#cac9c0')
  for(const x of [-8.5,7.6]){
    box(roof,x,1,0,1.45,.5,9,'#cfc7b8','#b8b5aa','#695542')
    for(let j=0;j<9;j++)shrub(roof,x+r()*.5-.25,1.17,j-4,1.5,.85+r()*.9)
  }
  // Cache immutable world-space corners. All orbital motion is in the camera.
  scene.updateMatrixWorld(true)
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return
    mesh.userData.faces=mesh.userData.fills.map((fill,j)=>{
      const vertices=Array.from({length:4},(_,k)=>new Vector3().fromBufferAttribute(geometry.attributes.position,4*j+k).applyMatrix4(mesh.matrixWorld))
      const normal=new Vector3().fromBufferAttribute(geometry.attributes.normal,4*j).transformDirection(mesh.matrixWorld)
      return {fill,normal,vertices,plane:normal.dot(vertices[0])}
    })
  })
  return {scene,base,floors,roof,zones,dispose(){zones.dispose();geometry.dispose();surface.dispose();foliage.dispose()}}
}
