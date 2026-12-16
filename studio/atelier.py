"""Ayvon 17. Room coordinates are east, south, up in metres. Blender is east, north, up."""
import bpy,random,math,os,json,sys,subprocess
from math import sin,cos,pi,ceil,tau,sqrt
from mathutils import Vector,Euler
from pathlib import Path
from types import SimpleNamespace
root=Path(__file__).resolve().parent.parent
os.chdir(root)
work=Path(os.environ.get('STUDIO_TEMP','/tmp/atelier'));work.mkdir(exist_ok=True,parents=True)
assets=root/'public/17'
plan=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {tourPlan} from './src/tour/plan.js';import data from './public/residence.json' with {type:'json'};console.log(JSON.stringify(tourPlan(data)))"""]))
p=SimpleNamespace(**plan)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
sc.render.engine='CYCLES';sc.cycles.use_denoising=False;sc.cycles.max_bounces=6
sc.cycles.diffuse_bounces=4;sc.cycles.sample_clamp_indirect=6
sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.045
sc.render.resolution_percentage=100;sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.render.resolution_x=1600;sc.render.resolution_y=1000
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGB'
sc.world=bpy.data.worlds.new('North light');sc.world.use_nodes=True
world=sc.world.node_tree.nodes.get('Background')
world.inputs[0].default_value=(.78,.88,1,1);world.inputs[1].default_value=1.65
random.seed(17)
rnd=random.random
V=lambda a:Vector((a[0],-a[1],a[2]))
def rgb(s):
    return tuple((int(s[i:i+2],16)/255)**2.2 for i in [0,2,4])
def group(name):
    global coll
    coll=bpy.data.collections.new(name)
    sc.collection.children.link(coll)
def mat(name,col,texture='',rough=.78,metal=0,emit=0,alpha=1):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nt=m.node_tree; b=nt.nodes.get('Principled BSDF')
    rgba=(*rgb(col),1)
    b.inputs['Base Color'].default_value=rgba
    m.diffuse_color=rgba
    b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if texture:
        tex=nt.nodes.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(str(assets/(texture+'.jpg')),check_existing=True)
        tex.location=(-830,370)
        mul=nt.nodes.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.location=(-500,400)
        mul.inputs[0].default_value=1
        mul.inputs[1].default_value=rgba
        nt.links.new(tex.outputs[0],mul.inputs[2]);nt.links.new(mul.outputs[0],b.inputs['Base Color'])
        bump=nt.nodes.new('ShaderNodeBump');bump.location=(-480,-32)
        bump.inputs['Strength'].default_value=.36;bump.inputs['Distance'].default_value=.003 if texture in ['flax','boucle','suzani'] else .0018
        nt.links.new(tex.outputs[0],bump.inputs['Height']);nt.links.new(bump.outputs[0],b.inputs['Normal'])
        if texture in ('boucle','flax','atlas'):b.inputs['Sheen Weight'].default_value=.19
    if emit:
        b.inputs['Emission Color'].default_value=rgba;b.inputs['Emission Strength'].default_value=emit
    if alpha<1:
        b.inputs['Alpha'].default_value=alpha
    m['map']=texture;m['rough']=rough;m['metal']=metal;m['glow']=emit;m['opacity']=alpha
    return m
wall=mat('Limewash • ivory','fffbf1','plaster')
clay=mat('Limewash • sand','e5ccb1','plaster')
trav=mat('Travertino Romano','fff1d9','stone',.48)
dark=mat('Basalt','50433a','stone',.43)
oak=mat('Oiled oak','d39561','timber',.45)
nut=mat('Smoked elm','925731','timber',.4)
parquet=mat('French oak','ffd1a6','parquet',.51)
bronze=mat('Champagne bronze','c18a4e','',.29,.67)
black=mat('Patinated brass','40352e','',.37,.27)
rug=mat('Bukhara • wool','fffaf3','suzani',.95)
ivory=mat('Cream bouclé','fff6e9','boucle',.95)
edge=mat('Piping','bea98c','',.85)
flax=mat('Dune drapery','f6e7d3','flax',.95)
paper=mat('Washi','ffe6bd','flax',.83,0,1.9)
glow=mat('Hidden light','ffd197','',.6,0,3.7)
glass=mat('Low iron glass','bcdaef','',.13,.09,0,.085)
velvet=mat('Juniper','4e6852','boucle')
red=mat('Persimmon','cb6439','boucle')
rust=mat('Sienna','a34428','flax')
ikat=mat('Margilan silk','ffffff','atlas',.56)
ink=mat('Ink','1f282a','',.47)
art=mat('Chimgan • woven landscape','ffffff','chimgan')
pot=mat('Chalk slip','d2bba2','plaster')
jade=mat('Green glaze','294d46','',.19)
linen=mat('Stone linen','fff4e6','flax')
def add(name,block):
    o=bpy.data.objects.new(name,block)
    coll.objects.link(o)
    return o
def mesh(name,pts,faces,m,uv=None,smooth=False):
    g=bpy.data.meshes.new(name)
    g.from_pydata([V(a) for a in pts],[],faces);g.update()
    g.materials.append(m)
    if uv:
        layer=g.uv_layers.new()
        for l in g.loops:layer.data[l.index].uv=uv[l.vertex_index]
    if smooth:g.polygons.foreach_set('use_smooth',[True]*len(g.polygons))
    return add(name,g)
def sheet(name,fn,nu,nv,m,rep=(1,1),flip=False,smooth=False):
    pts=[];uv=[];faces=[]
    for j in range(nv+1):
        for i in range(nu+1):
            u=i/nu;v=j/nv;k=len(pts)
            pts.append(fn(u,v));uv.append((u*rep[0],v*rep[1]))
            if i<nu and j<nv:
                q=(k,k+1,k+nu+2,k+nu+1)
                faces.append(q[::-1] if flip else q)
    return mesh(name,pts,faces,m,uv,smooth)
def box(name,x,y,z,w,d,h,m,bev=0,angle=0):
    # Face-specific grain directions. Normals point out after flipping the depth axis.
    pts=[];uv=[];faces=[]
    for a,b,c in [(0,1,2),(1,2,0),(2,0,1)]:
        for side in [-1,1]:
            q=len(pts)
            for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                loc=[0]*3;loc[a]=side;loc[b]=i;loc[c]=j
                pts.append((loc[0]*w/2,loc[1]*d/2,loc[2]*h/2))
                uv.append(((i+1)/2,(j+1)/2) if a==0 else ((j+1)/2,(i+1)/2))
            faces.append(tuple(range(q,q+4))[::(-side)])
    o=mesh(name,pts,faces,m,uv)
    o.location=V((x,y,z));o.rotation_euler.z=-angle
    if bev>0:
        b=o.modifiers.new('Soft edges','BEVEL');b.width=bev;b.segments=3;b.harden_normals=True
        o.modifiers.new('Crisp faces','WEIGHTED_NORMAL')
    return o
def rod(name,a,b,r,m,r2=None,n=10):
    vec=V(b)-V(a);l=vec.length
    r2=r if r2 is None else r2
    pts=[(cos(tau*i/n)*s,sin(tau*i/n)*s,z) for z,s in [(0,r),(l,r2)] for i in range(n)]
    faces=[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    faces+=[list(range(n)),list(reversed(range(n,2*n)))]
    o=mesh(name,pts,faces,m,[(i/n,j) for j in (0,1) for i in range(n)])
    for poly in o.data.polygons[:-2]:poly.use_smooth=True
    o.location=V(a);o.rotation_mode='QUATERNION';o.rotation_quaternion=Vector((0,0,1)).rotation_difference(vec)
    return o
def disc(name,x,y,z,r,h,m,n=32):
    return rod(name,(x,y,z),(x,y,z+h),r,m,n=n)
def lathe(name,x,y,z,profile,m,N=32,scale=1,wiggle=0):
    def shape(u,v):
        a=u*tau
        r,h=profile[round(v*(len(profile)-1))]
        r*=1+wiggle*sin(a*12)
        return (x+r*cos(a),y+scale*r*sin(a),z+h)
    return sheet(name,shape,N,len(profile)-1,m,(2,1),True,True)
def loop(name,points,r,m,n=5,closed=False):
    pts=[];faces=[]
    N=len(points)
    for i,t in enumerate(points):
        p=Vector(t)
        axis=(Vector(points[(i+1)%N if closed else min(i+1,N-1)])-Vector(points[(i-1)%N if closed else max(i-1,0)])).normalized()
        b=axis.cross(Vector((0,0,1) if abs(axis.z)<.95 else (1,0,0))).normalized()
        c=axis.cross(b)
        for j in range(n):
            a=tau*j/n
            pts.append(tuple(p+r*(b*cos(a)+c*sin(a))))
            if i or closed:
                k=((i-1)%N)*n
                faces.append((i*n+j,i*n+(j+1)%n,k+(j+1)%n,k+j))
    return mesh(name,pts,faces,m,smooth=True)
def plane(name,x,y,a,b,lo,hi,m=wall,step=.105):
    l=math.hypot(a-x,b-y)
    if l<.00001 or hi<=lo:return
    return sheet(name,lambda u,v:(x+(a-x)*u,y+(b-y)*u,lo+(hi-lo)*v),ceil(l/step),ceil((hi-lo)/step),m,(l/2,(hi-lo)/2))
def floor(name,x,y,a,b,z,m,step=.071,rep=(1,1),flip=False):
    return sheet(name,lambda u,v:(x+(a-x)*u,b-(b-y)*v,z),ceil((a-x)/step),ceil((b-y)/step),m,rep,flip)
def lamp(name,loc,watts,size,col=(1,.59,.29),target=None):
    l=bpy.data.lights.new(name,'AREA' if target else 'POINT')
    o=add(name,l);o.location=V(loc);l.energy=watts;l.color=col
    if target:
        l.shape='DISK';l.size=size
        o.rotation_euler=(V(target)-o.location).to_track_quat('-Z','Y').to_euler()
    else:l.shadow_soft_size=size
    return o
group('01  /  Shell and joinery')
W,D,Z,H,T=p.W,p.D,p.Z,p.H,p.T
L,R,A,E=p.L,p.R,p.A,p.E
N,S=p.NW
C,F=p.SW
floor('Chevron oak',0,0,W,D,0,parquet,.042,(2,1.875))
floor('Oak • hall',p.x1,D,p.x2,Z,0,parquet,.08,(1.25,1))
floor('Balcony tile',0,p.stop,W,0,-.009,trav,.078,(4,1))
for i in range(1,8):box('Grout',i*.6,p.stop/2,-.007,.003,-p.stop,.002,dark)
floor('Living ceiling',0,0,W,D,H,wall,.148,flip=True)
floor('Hall ceiling',p.x1,D,p.x2,Z,H,clay,.14,flip=True)
floor('Overhang',0,p.stop,W,0,H,oak,.165,(11,1),True)
def wallpiece(x,y,a,b,m=wall):
    plane('Plaster',x,y,a,b,0,H,m)
    box('Skirt',(x+a)/2,(y+b)/2,.044,abs(a-x) or .032,abs(b-y) or .032,.088,m)
wallpiece(W,0,W,D)
wallpiece(W,D,R,D);wallpiece(L,D,0,D)
plane('Hall opening',R,D,L,D,2.42,H)
wallpiece(p.x1,D+T,L,D+T);wallpiece(R,D+T,p.x2,D+T);plane('Lintel',L,D+T,R,D+T,2.42,H)
wallpiece(p.x1,Z,p.x1,D+T,clay);wallpiece(p.x2,D+T,p.x2,Z,clay);wallpiece(p.x2,Z,p.x1,Z)
for x in (L,R):
    box('Walnut reveal',x,D+T*.5,1.2,.053,T+.1,2.4,nut,.006)
    for a in [D-.04,D+T+.04]:box('Architrave',x,a,1.21,.086,.035,2.42,oak,.004)
box('Walnut reveal',(L+R)/2,D+T/2,2.4,R-L+.08,T+.1,.087,nut,.006)
def door(label,x,y,a):
    def part(n,u,z,w,h,t,m,d):
        box(n,x+u*cos(a)-sin(a)*d,y+u*sin(a)+cos(a)*d,z,w,t,h,m,.003,a)
    part(label,0,1.16,1.02,2.32,.037,black,.021)
    part('Flush door',0,1.15,.938,2.30,.022,nut,.054)
    for j in range(5):part('Bronze inlay',-.38+.032*j,1.15,.006,2.29,.009,bronze,.065)
    part('Handle plate',.344,1,.047,.218,.025,black,.069)
    part('Handle',.345,1,.025,.032,.053,bronze,.107)
    part('Lever',.28,1,.154,.031,.026,bronze,.141)
door('Kitchen',p.x1,p.kit,-pi/2);door('Bathroom',p.x2,p.bath,pi/2)
door('Bedroom',p.bed,D+T,0);door('Front door',p.front,Z,pi)
box('Hall cupboard',5.97,Z-.14,1.4,.82,.28,2.8,oak,.014)
for i in range(17):box('Tambour',5.595+.047*i,Z-.3,1.4,.032,.035,2.75,nut)
for z in [1.03,1.09]:box('Pull',5.96,Z-.34,z,.32,.04,.015,bronze)
for x,y in [(4.13,5.15),(5.71,5.15),(4.13,6.5),(5.71,6.5)]:
    disc('Inset',x,y,H-.03,.075,.025,black)
    disc('Spot',x,y,H-.034,.052,.003,glow)
lamp('Vestibule',(4.95,5.8,2.84),88,1.6,target=(5,5.8,.6))
group('02  /  North and west openings')
wallpiece(0,D,0,F);wallpiece(0,C,0,0)
plane('Sill',0,F,0,C,0,.51);plane('Lintel',0,F,0,C,2.67,H)
for y in (C,F,(C+F)/2):box('Thermal break',-.025,y,1.585,.155,.047,2.18,black,.005)
for h in (.51,2.67):box('Thermal break',-.03,(C+F)/2,h,.159,F-C+.04,.048,black)
box('West travertine sill',.014,(C+F)/2,.48,.24,F-C+.128,.053,trav,.005)
plane('West glass',-.04,F,-.04,C,.53,2.66,glass,.46)
for x,a in [(0,N),(S,A),(E,W)]:
    wallpiece(x,0,a,0)
    plane('Stucco return',a,-T,x,-T,0,H,clay)
for x,a in [(N,S),(A,E)]:
    plane('Spandrel',x,0,a,0,2.66,H)
    plane('Spandrel',a,-T,x,-T,2.66,H)
    for xx in (x,a):box('Bronze frame',xx,-T/2,1.33,.052,T+.045,2.66,black,.003)
    for h in (.015,2.648):box('Slider channel',(x+a)/2,-T/2,h,a-x,T,.029,black)
plane('North glass',N,-.062,S,-.062,.02,2.63,glass,.49)
box('Mullion',(N+S)/2,-.065,1.33,.039,.08,2.63,black)
for x in [E+.038,E*2-A+.038]:box('Open sliding door',x,.051,1.32,.056,.04,2.62,black,.006)
for h in [.047,2.6]:box('Track',(3*E-A)/2+.038,.053,h,E-A,.04,.04,black)
plane('Sliding glass',E+.038,.05,2*E-A+.038,.05,.05,2.6,glass,.58)
rod('Pull handle',(E+.129,.154,.845),(E+.129,.154,1.33),.014,bronze)
for h in [.87,1.3]:rod('Handle post',(E+.129,.154,h),(E+.129,.069,h),.012,bronze)
for x in [0,W]:box('Balcony edge',x,p.stop/2,H*.5,.067,-p.stop,H,trav)
for x in [0,*p.poles,W]:box('Post',x,p.stop,.56,.027,.051,1.12,black)
for h in [.04,p.rail]:box('Railing',W/2,p.stop,h,W,.063,.048,black,.008)
plane('Laminated glass',0,p.stop,W,p.stop,.047,1.105,glass,.49)
for i in range(1,19):box('Soffit',i*.26,-.47,H-.023,.248,.66,.041,nut)
# Curtains narrowing into hand-pinched headers.
def curtain(start,w,offset,side=False):
    def folds(u,v):
        t=start+w*(u+(.5-u)*v*.17)+.024*sin(7*v+u*1.8)
        phase=2*pi*round(w/.113)*u+.19*sin(v*5+u*6)
        a=offset+(.052+.019*(1-v))*sin(phase)+.011*sin(phase*2+.7)+.008*sin(3*u+6*v)
        return (a if side else t,t if side else a,.018+.02*(1-v)*sin(17*u)+v*(H-.07))
    sheet('Pleated linen',folds,round(w/.113)*10,23,flax,(w*1.3,2),side,True)
curtain(.06,.6,.134);curtain(1.63,.32,.126);curtain(4.2,.54,.18)
curtain(.74,.805,.14,True);curtain(3.067,.84,.145,True)
for x,y,w,d in [(2.4,.246,4.8,.079),(.25,2.25,.079,4.5),(4.553,2.25,.09,4.5),(2.4,4.32,4.8,.09)]:
    box('Cove',x,y,H-.061,w,d,.12,wall)
    box('Cove strip',x,y,H-.123,w*.92,d*.92,.009,glow)
group('03  /  Bouclé and silk')
floor('Wool',.45,.68,3.265,3.8,.016,rug,.033)
for y in [.669,3.812]:
    box('Bound edge',1.858,y,.014,2.825,.022,.018,edge)
    for i in range(90):
        box('Tassel',.48+.031*i,y+(-.031 if y<1 else .031),.009,.022,.049+rnd()*.03,.006,linen)
# Each cushion is a superellipsoid. Compress its edges, then gather the fabric at the seams.
def power(t,n):return math.copysign(abs(t)**n,t)
def puff(name,pos,dims,material,rx=0,ry=0,rz=0,shape=.37,trim=False,detail=32):
    x,y,z=pos;w,d,h=dims
    a=Euler((rx,ry,rz)).to_matrix()
    def form(u,v):
        lat=(v-.5)*pi;theta=u*tau
        X=power(cos(theta),shape)*power(cos(lat),shape)
        Y=power(sin(theta),shape)*power(cos(lat),shape)
        Z=power(sin(lat),shape)
        gathers=.0045*sin(29*u+sin(37*v))*abs(Z)**2+.0032*sin(23*Y+13*Z)*abs(Y*Z)
        if trim:
            X*=1+.082*sin(3*Y+1)*cos(4*Z)+.061*cos(8*Y+1.42*Z)*abs(Z)**4
            Z-=.108*(1-abs(Y))**5*max(Z,0)**3
        t=a@Vector((X*(w/2+gathers),Y*(d/2+gathers),Z*h/2))
        return (x+t.x,y+t.y,z+t.z)
    sheet(name,form,detail,18 if trim else 16,material,(1 if material==ikat else 3,1),True,True)
    if trim:
        def piping(t):
            q=a@Vector((0,power(cos(t),shape)*d*.496,power(sin(t),shape)*h*.496))
            return (x+q.x,y+q.y,z+q.z)
        loop('Cushion seam',[piping(tau*i/52) for i in range(52)],.0045,material if material!=ikat else rust,5,True)
box('Platform',.64,2.19,.088,.879,2.61,.131,nut,.052)
puff('Plinth',(.64,2.18,.237),(1.04,2.83,.315),ivory,shape=.25,detail=48)
puff('Continuous back',(.315,2.18,.625),(.43,2.786,.887),ivory,ry=-.145,shape=.293,detail=40)
for y in [.895,3.47]:puff('Rolled arm',(.729,y,.453),(1.023,.324,.65),ivory,shape=.43)
puff('Chaise return',(1.29,3.04,.227),(1.142,.931,.335),ivory,shape=.28)
for j in range(3):
    y=1.37+.811*j
    puff('Seat '+str(j+1),(.815 if j<2 else 1.138,y,.42),(.849 if j<2 else 1.508,.824,.228),ivory,shape=.312)
    puff('Upholstered back',(.514,y,.818),(.31,.829,.694),ivory,ry=-.223,shape=.394)
for j,(co,size,m,rot) in enumerate([
    ((.803,1.231,.789),(.203,.515,.553),velvet,(.154,-.331,-.34)),
    ((.863,1.599,.748),(.244,.49,.471),ikat,(-.17,-.422,.282)),
    ((.842,2.688,.793),(.215,.624,.538),red,(.046,-.36,-.125)),
    ((.899,3.139,.805),(.214,.589,.578),ikat,(.292,-.376,.385)),
    ((1.088,2.937,.681),(.243,.485,.312),velvet,(-.13,-.41,.09))
]):
    puff('Atlas '+str(j+1),co,size,m,*rot,.61,True)
def blanket(u,v):
    fold=.022*cos(24*u+2.1*v)+.012*sin(37*u-5*v)+.004*sin(103*u)
    return (1.28+u*.449+.047*sin(v*5),2.721+min(.683,v*.941)+.062*sin(3*u)+.059*max(v-.69,0),.58+fold-.98*max(0,v-.706))
sheet('Knitted throw',blanket,56,34,red,(1,2),True,True)
for i in range(27):
    x,y,z=blanket(i/26,1)
    rod('Wool fringe',(x,y,z),(x+.003,y+.012,z-.063-rnd()*.03),.005,red,n=5)
group('04  /  Reading table')
x,y=2.09,1.96
disc('Pedestal',x,y,.017,.287,.317,nut)
for j in range(42):
    a=tau*j/42
    rod('Fluted oak',(x+.29*cos(a),y+.29*sin(a),.038),(x+.29*cos(a),y+.29*sin(a),.305),.019,oak,n=6)
lathe('Oval • travertine',x,y,.32,[(.001,-.017),(.378,-.017),(.411,-.007),(.426,.008),(.428,.046),(.415,.065),(.38,.078),(.01,.078)],trav,48,1.325)
def oval(u,v):return x+.397*u*cos(tau*v),y+.526*u*sin(tau*v),.3986
sheet('Honed stone top',oval,15,64,trav,(1,2),True)
def book(x,y,z,w,d,m,angle=0):
    box('Book • pages',x,y,z+.019,w,d,.038,linen,.004,angle)
    for s in [0,.04]:box('Hardcover',x,y,z+s,w+.005,d+.005,.006,m,.002,angle)
    for i in range(4):box('Print',x-.018*sin(angle),y+.038*cos(angle)+i*.009,z+.044,w*(.36 if i==2 else .7),.003,.001,edge,0,angle)
book(2.12,2.133,.4,.32,.248,black,-.12);book(2.12,2.125,.447,.242,.19,rust,.068)
def vase(x,y,z,r,h,m):
    lathe('Wheel-thrown ceramic',x,y,z,[(r*a,h*b) for a,b in [(.003,0),(.61,0),(.68,.04),(.88,.14),(.984,.32),(1,.43),(.936,.545),(.708,.67),(.35,.77),(.31,.82),(.299,.98),(.31,1),(.243,1),(.224,.75),(.01,.7)]],m,32)
vase(2.063,1.763,.4,.124,.241,jade)
lathe('Porcelain cup',2.316,1.943,.4,[(.001,0),(.035,0),(.05,.013),(.054,.069),(.05,.07),(.046,.02),(.001,.015)],linen)
disc('Tea',2.316,1.943,.456,.051,.002,nut)
loop('Handle',[(2.364+.03*cos(t),1.943,.441+.023*sin(t)) for t in [-pi/2+i*pi/16 for i in range(17)]],.005,linen)
group('05  /  Bespoke cabinetry')
box('Low console',2.112,4.353,.47,1.735,.263,.776,nut,.027)
for j in range(39):box('Cabinet reeds',1.286+j*.044,4.21,.474,.036,.031,.729,oak)
box('Console stone',2.108,4.349,.891,1.797,.307,.07,trav,.014)
vase(1.583,4.31,.933,.122,.32,pot);vase(1.846,4.301,.933,.086,.189,black)
book(2.625,4.299,.932,.371,.218,rust)
book(2.639,4.299,.978,.323,.199,velvet,-.09)
box('Landscape frame',2.082,4.427,1.817,1.731,.061,1.302,black,.006)
box('Raw linen mount',2.082,4.392,1.817,1.695,.019,1.263,linen)
sheet('Chimgan',lambda u,v:(2.836-1.508*u,4.371,1.279+v*1.082),28,18,art)
for x in [1.06,3.129]:
    for j in [-1,1]:
        rod('Sconce',(x,4.362,1.767),(x,4.362,1.767+j*.239),.03,paper)
    disc('Fitting',x,4.362,1.743,.037,.053,bronze)
box('Pier',2.212,.037,1.44,.435,.076,2.872,nut)
for j in range(9):box('Slat',2.035+.045*j,.083,1.45,.025,.041,2.899,oak)
for h,r in [(1.934,.142),(1.59,.115),(1.295,.088)]:
    rod('Brass relief',(2.213,.11,h),(2.213,.145,h),r,bronze,n=32)
    rod('Glazed medallion',(2.213,.146,h),(2.213,.158,h),r*.805,jade,n=32)
box('Travertine screen wall',4.74,2.141,1.461,.109,2.568,2.908,trav,.009)
for y in [.301,3.442]:
    for i in range(13):box('Walnut fin',4.718,y+.052*i,1.45,.114,.031,2.895,nut)
box('Media plinth',4.541,2.19,.397,.472,2.396,.388,nut,.024)
for i in range(4):box('Joinery',4.3,1.302+i*.593,.397,.038,.578,.362,oak,.006)
box('Media top',4.529,2.19,.605,.518,2.436,.057,dark,.009)
box('Display',4.62,2.065,1.49,.098,1.807,1.042,ink,.018)
plane('Anti-glare screen',4.565,1.182,4.565,2.948,.993,1.985,mat('TV glass','142027','',.184,.43),.17)
box('Speaker',4.382,2.062,.681,.146,1.12,.09,ink,.026)
vase(4.493,3.119,.635,.135,.334,pot)
book(4.48,1.178,.642,.214,.278,velvet)
group('06  /  Lanterns')
def pendant(x,y,h,r,b,style):
    rod('Cable',(x,y,h+b*.52),(x,y,H),.005,black,n=6)
    disc('Canopy',x,y,H-.056,.06,.038,bronze)
    disc('Capsule',x,y,h+b*.422,.042,.105,bronze)
    def prof(t):
        return (.06+.94*max(.0001,cos((t-.5)*pi))**(.67 if style else .48))*(1+.013*sin(64*pi*t))
    lathe('Hand-folded silk',x,y,h,[(r*prof(i/48),b*(i/48-.5)) for i in range(49)],paper,48,1,.009)
    for i in [0,1,8,16,24,32,40,47,48]:
        rad=r*prof(i/48)+.0015
        loop('Bamboo hoop',[(x+rad*cos(a),y+rad*sin(a),h+b*(i/48-.5)) for a in [j*tau/40 for j in range(40)]],.0018,edge,4,True)
    disc('Cap',x,y,h-b*.5-.011,.042,.017,bronze)
pendant(1.783,2.087,2.207,.385,.402,0)
pendant(2.271,1.515,2.369,.213,.34,1)
pendant(2.195,2.537,2.445,.174,.221,0)
disc('Foot',.449,4.086,0,.213,.052,dark)
rod('Standard',(.449,4.086,.052),(.449,4.086,1.521),.015,bronze)
lathe('Reading lamp',.449,4.086,1.407,[(.256,0),(.174,.332)],paper,96,1,.031)
lamp('Reading lamp',(.449,4.086,1.378),15,.166)
group('07  /  Foliage')
greens=[mat('Leaf '+str(j),h,'',.604) for j,h in enumerate(['374526','688049','869553','4e6b36','284735'])]
def leaf(base,yaw,pitch,length,width,m):
    c,s=cos(yaw),sin(yaw)
    def blade(u,v):
        b=u*length*cos(pitch)
        a=(v-.5)*width*max(.001,sin(pi*u))**.73
        return (base[0]+c*b+s*a,base[1]+s*b-c*a,base[2]+length*(u*sin(pitch)+.21*sin(pi*u))+.32*abs(a)+.27*a)
    sheet('Lanceolate',blade,4,2,m,(1,1),False,True)
def twig(x,y,z,ht,n=7,span=.39):
    for i in range(n):
        a=2.4*i+rnd()*.25;w=ht*span*(.3+.79*rnd());h=ht*(.45+.55*rnd())
        p1=(x+.41*w*cos(a),y+.41*w*sin(a),z+.59*h)
        p2=(x+w*cos(a+.24),y+w*sin(a+.24),z+h)
        rod('Stem',(x,y,z),p1,.009*ht,nut,.006*ht,5)
        rod('Branch',p1,p2,.006*ht,nut,.0015*ht,5)
        for j in range(8):
            v=.23+j*.11
            base=tuple(e*(1-v)+f*v for e,f in zip(p1,p2))
            leaf(base,j*2.4+a,rnd()*1.23-.37,(.133+.094*rnd())*ht,.076*ht,random.choice(greens))
def plant(x,y,h,r,s=1):
    b=r*2
    lathe('Sandstone planter',x,y,.008,[(r*.57,0),(r*.76,b*.09),(r,b*.74),(r*.959,b),(r*.88,b),(r*.84,b*.78)],pot,26)
    disc('Earth',x,y,b*.893,r*.91,.019,dark)
    if s>1:
        rod('Stem',(x,y,b*.88),(x+.05,y,h*.48),.025,nut,.014)
        for i in range(3):
            a=i*2.4
            seed=x+.19*cos(a),y+.19*sin(a),h*(.48+i*.058)
            rod('Bough',(x+.05,y,h*.48),seed,.015,nut,.008)
            twig(*seed,h*.445,8,.319)
    else:twig(x,y,b*.897,h-b,10)
plant(.504,.42,1.996,.225,2);plant(4.375,.43,1.48,.194)
plant(.285,p.stop+.305,1.165,.192);plant(4.465,p.stop+.29,1.617,.207)
twig(2.063,1.763,.641,.446,6,.57);twig(4.493,3.119,.953,.318,5,.34)
