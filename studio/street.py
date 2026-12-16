# Distant urban context for the editable Cycles file. Align the street and
# surrounding blocks with the low-poly geometry in neighborhood.js.
group('09  /  Indicative streetscape')
random.seed(53)
ground=-p.level
con=mat('Pavement','b9b29e')
facade=mat('Facade cream','e4d6c3')
windows=mat('Sky reflection','7a95a5','',.27,.34)
shade=mat('Brise soleil','927966')
cloud=mat('Distant blue','aabaca')
foliage=[mat('Tree crown '+str(j),h) for j,h in enumerate(['617638','425931','758943','88935a','3e623d','708747'])]
asphalt=mat('Asphalt','777775')
box('Ground',0,0,ground-.15,390,340,.26,con)
box('West road',-16.9,-6,ground,9.3,170,.045,asphalt)
box('North road',0,-16.657,ground,190,9.9,.056,asphalt)
for i in range(-14,14):
    box('Road marking',i*4.96,-16.657,ground+.036,2.62,.099,.011,facade)
def neighbor(x,y,w,d,f,detail):
    h=f*3.23
    box('Main block',x,y,ground+h/2,w,d,h,windows if detail else cloud)
    box('Roof',x,y,ground+h,w+.58,d+.58,.41,facade)
    box('Shaft',x+1,y-.3,ground+h+.76,3,2,1.45,con)
    if not detail:
        for k in range(round(f)):
            box('Distant floor',x,y,ground+.4+3.23*k,w+.3,d+.3,1.18,con)
        for k in range(7):
            box('Distant mullion',x+(w-.52)*(k/6-.5),y,ground+h/2,.68,d+.22,h,con)
            box('Distant return',x,y+(d-.52)*(k/6-.5),ground+h/2,w+.22,.68,h,con)
        return
    for k in range(f):
        box('Floor',x,y,ground+.32+3.23*k,w+.27,d+.27,.842,facade)
        for i in [-1,1]:
            box('Recess',x+w*.254*i,y+d/2+.203,ground+.32+3.23*k,3.3,1.142,.28,con)
            box('Rail',x+w*.254*i,y+d/2+.656,ground+1.03+3.23*k,3.3,.074,.89,shade)
    for i in range(9):
        box('Pier',x+(w-.51)*(i/8-.5),y,ground+h/2,.66,d+.33,h,facade)
    for i in range(7):
        box('Pier',x,y+(d-.42)*(i/6-.5),ground+h/2,w+.39,.502,h,facade)
for spec in [(-48,-42,20,13,5),(-1,-51,17,12,3),(21,-45,19,14,6),(44,-41,15,14,5),(-46,2,14,10,4),(55,4,18,13,5),(-48,-16,14,13,5),(-22,-58,14,12,6)]:
    neighbor(*spec,True)
for i in range(29):
    a=-pi*.14+i*.083
    neighbor(-cos(a)*(91+22*rnd()),-sin(a)*(98+23*rnd()),9+rnd()*10,12,rnd()*7+4,False)
# Reuse detailed, irregular foliage clusters without duplicating geometry.
import bmesh
crowns=[]
for i in range(9):
    bm=bmesh.new()
    shrub=random.Random(82+i)
    for j in range(68):
        a=j*2.4;h=rnd()*1.65-.77;w=(.43+.419*rnd())*sqrt(1-h*h)
        o=Vector((cos(a)*w,sin(a)*w,h))
        obj=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=.21+rnd()*.23)
        for vert in obj['verts']:vert.co=vert.co*(.85+.35*rnd())+o
        col=random.randrange(0,6)
        for t in range(68):
            angle=t*2.4;z=shrub.uniform(-1,1);q=sqrt(1-z*z)
            pos=o+Vector((cos(angle)*q,sin(angle)*q,z))*shrub.uniform(.26,.43)
            a=Vector((sin(angle),cos(angle),.37))*shrub.uniform(.024,.062)
            b=Vector((-cos(angle),sin(angle),shrub.uniform(-.61,.61)))*shrub.uniform(.024,.061)
            leafFace=bm.faces.new([bm.verts.new(pt) for pt in (pos-a,pos-b,pos+a,pos+b)])
            leafFace.material_index=shrub.choice([col,col,0,2,5])
        for v in obj['verts']:
            for f in v.link_faces:f.material_index=col
    g=bpy.data.meshes.new('Plane tree foliage')
    for m in foliage:g.materials.append(m)
    bm.to_mesh(g);bm.free()
    for f in g.polygons:f.use_smooth=True
    crowns.append(g)
def bigtree(x,y,h):
    rod('Trunk',(x,y,ground),(x+.2,y,ground+h*.8),.151,nut,.082)
    o=add('Plane tree',random.choice(crowns));o.location=V((x,y,ground+h*.721))
    r=h*.271
    o.scale=(r,r,r*1.18);o.rotation_euler.z=tau*rnd()
for i in range(19):
    x=-64+5.72*i
    if abs(x+16.9)>5:
        for j in (-9,-24,-30):bigtree(x+rnd(),j-rnd(),8+rnd()*6.6)
for i in range(11):
    for j in [-9,-24,-30]:
        bigtree(j-rnd(),5.25*i-8,8+rnd()*6)
for i in range(12):bigtree(-24-rnd(),-33-i*5,10+rnd()*6)
# Soft atmospheric depth through the windows.
nt=sc.world.node_tree
path=nt.nodes.new('ShaderNodeLightPath')
mix=nt.nodes.new('ShaderNodeMixRGB')
mix.inputs[1].default_value=(.71,.86,1,1);mix.inputs[2].default_value=(.44,.661,.862,1)
nt.links.new(path.outputs['Is Camera Ray'],mix.inputs[0]);nt.links.new(mix.outputs[0],world.inputs['Color'])
