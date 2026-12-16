# Evaluate Blender modifiers, split hard edges and preserve UV seams. Bake RGB
# irradiance into three custom vertex attributes and export metric glTF 2.0.
import numpy as np,struct,gzip
graph=bpy.context.evaluated_depsgraph_get()
graph.update(); groups={}
for obj in sc.objects:
    if obj.type!='MESH':continue
    ob=obj.evaluated_get(graph)
    g=ob.to_mesh()
    g.calc_loop_triangles()
    m=g.materials[0]
    groupdata=groups.setdefault(m,[])
    # Positions and normals converted from Z-up to glTF +Y-up.
    v=np.array([tuple(ob.matrix_world@a.co) for a in g.vertices])
    v=v[:,[0,2,1]]*[1,1,-1]
    vert=np.empty(len(g.loops),np.int32)
    g.loops.foreach_get('vertex_index',vert)
    n=np.empty((len(g.loops),3),np.float32)
    g.corner_normals.foreach_get('vector',n.ravel())
    n=(n@np.array(ob.matrix_world.to_3x3()).T)[:,[0,2,1]]*[1,1,-1]
    uv=np.zeros((len(g.loops),2),np.float32)
    if g.uv_layers.active:g.uv_layers.active.data.foreach_get('uv',uv.ravel())
    uv[:,1]=1-uv[:,1]
    f=np.empty((len(g.loop_triangles),3),np.int32)
    g.loop_triangles.foreach_get('loops',f.ravel())
    groupdata.append((np.column_stack([v[vert],n,uv]),f))
    ob.to_mesh_clear()
c=0;pieces=[];verts=[];faces=[]
for m,pairs in groups.items():
    base=0;vv=[];ff=[]
    for v,f in pairs:
        vv.append(v);ff.append(f+base);base+=len(v)
    v,idx=np.unique(np.round(np.concatenate(vv),5),axis=0,return_inverse=True)
    f=idx.flatten()[np.concatenate(ff)]
    v=v.astype('f')
    # Exclude degenerate triangles at polar seams and retain thin leaves.
    j=v[f,:3];normal=np.cross(j[:,1]-j[:,0],j[:,2]-j[:,0])
    f=f[np.linalg.norm(normal,axis=1)>1.e-10]
    verts.append(np.column_stack((v[:,:6],np.full(len(v),m['glow']))))
    if m['opacity']>.99:faces.append(c+f)
    pieces.append((m,v,f,c))
    c+=len(v)
vv=np.concatenate(verts).astype('f');ff=np.concatenate(faces).astype('i')
with open(work/'mesh.bin','wb') as f:
    f.write(struct.pack('II',len(vv),len(ff)));vv.tofile(f);ff.tofile(f)
if not os.getenv('REUSE_LIGHT'):
    subprocess.run(['g++','-std=c++17','-O3','-ffast-math','-fopenmp','studio/radiance.cpp','-o',str(work/'trace')],check=True)
    subprocess.run([str(work/'trace'),str(work/'mesh.bin'),str(work/'bake.bin')],env=dict(os.environ,OMP_NUM_THREADS='8'),check=True)
baked=np.fromfile(work/'bake.bin','u1').reshape(c,3,3)
def pack(parts,label,standalone=False):
    data=bytearray()
    gl={'asset':{'version':'2.0','generator':'Ayvon Studio • Blender 4.3'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':label,'mesh':0,'scale':[.00025]*3}],'meshes':[{'primitives':[]}],'materials':[],'accessors':[],'bufferViews':[]}
    def buf(b,**attrs):
        view={'buffer':0,'byteOffset':len(data),'byteLength':len(b),**attrs}
        data.extend(b);data.extend(b'\0'*(-len(data)%4))
        gl['bufferViews'].append(view)
        return len(gl['bufferViews'])-1
    def acc(arr,typ,comp,normal=False,extra=0,position=False):
        arr=arr.astype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4'}[comp])
        view={'target':34963 if typ=='SCALAR' else 34962}
        if extra:
            arr=np.pad(arr,[(0,0),(0,extra)])
            view['byteStride']=arr.shape[1]*arr.itemsize
        ob={'bufferView':buf(arr.tobytes(),**view),'componentType':comp,'count':len(arr),'type':typ}
        if normal:ob['normalized']=True
        if position:
            ob['min']=arr[:,:3].min(axis=0).tolist();ob['max']=arr[:,:3].max(axis=0).tolist()
        gl['accessors'].append(ob);return len(gl['accessors'])-1
    images={}
    for m,v,f,start in parts:
        alb=m['map'];opacity=m['opacity']
        pbr={'baseColorFactor':[*list(m.diffuse_color)[:3],opacity],'roughnessFactor':m['rough'],'metallicFactor':m['metal']}
        spec={'name':m.name,'doubleSided':m.name.startswith('Leaf') or m in [glass,flax,paper],'pbrMetallicRoughness':pbr,'extras':{'ayvonMap':alb,'glow':m['glow']}}
        if opacity<1:spec['alphaMode']='BLEND'
        if standalone and m['glow']:
            spec['emissiveFactor']=list(m.diffuse_color)[:3]
        if alb and standalone:
            if alb not in images:
                img=(assets/(alb+'.jpg')).read_bytes()
                images[alb]=len(images)
                gl.setdefault('images',[]).append({'bufferView':buf(img),'mimeType':'image/jpeg','name':alb})
                gl.setdefault('textures',[]).append({'source':images[alb]})
            pbr['baseColorTexture']={'index':images[alb]}
        gl['materials'].append(spec)
        pos=np.rint(v[:,:3]*4000)
        assert np.max(np.abs(pos))<32767
        attributes={'POSITION':acc(pos,'VEC3',5122,extra=1,position=True),
                    'NORMAL':acc(np.rint(v[:,3:6]*127),'VEC3',5120,True,1)}
        if not standalone:
            attributes['TEXCOORD_0']=acc(np.round(np.clip(v[:,6:8]/4,-1,1)*32767),'VEC2',5122,True)
        else:
            attributes['TEXCOORD_0']=len(gl['accessors'])
            gl['accessors'].append({'bufferView':buf(v[:,6:8].astype('<f4').tobytes(),target=34962),'componentType':5126,'count':len(v),'type':'VEC2'})
        for ti,k in enumerate(['_DAY','_GOLD','_NIGHT']):
            attributes[k]=acc(baked[start:start+len(v),ti,:],'VEC3',5121,True,1)
        gl['meshes'][0]['primitives'].append({'attributes':attributes,'indices':acc(f.ravel(),'SCALAR',5123 if len(v)<65535 else 5125),'material':len(gl['materials'])-1})
    gl['buffers']=[{'byteLength':len(data)}]
    body=json.dumps(gl,separators=(',',':')).encode()
    body+=b' '*(-len(body)%4)
    binary=struct.pack('<4sIIII',b'glTF',2,28+len(body)+len(data),len(body),0x4e4f534a)+body+struct.pack('<II',len(data),0x004e4942)+data
    if standalone:(work/(label+'.glb')).write_bytes(binary)
    else:
        encoded=gzip.compress(binary,compresslevel=7,mtime=0)
        (assets/(label+'.glb.gz')).write_bytes(encoded)
        print(label,len(binary),len(encoded),flush=True)
pack(pieces,'Ayvon-17',True)
# Small independently downloadable GLB sections keep peak unpacking memory down.
sub=[];cost=0;sections=[]
for item in sorted(pieces,key=lambda e:-len(e[1])):
    if sub and cost+len(item[1])>29500:
        sections.append(sub);sub=[];cost=0
    sub.append(item);cost+=len(item[1])
if sub:sections.append(sub)
parts=[]
for k,sub in enumerate(sections):
    name='studio-'+str(k)
    pack(sub,name)
    parts.append(name+'.glb.gz')
(assets/'catalog.json').write_text(json.dumps({'files':parts,'unitId':p.unitId,'vertices':len(vv),'triangles':sum(len(f) for _,_,f,_ in pieces),'textures':sorted({m['map'] for m,*_ in pieces if m['map']})},indent=2)+'\n')
