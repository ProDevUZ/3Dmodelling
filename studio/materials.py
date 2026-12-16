"""Generate tileable PBR colour maps and the original Chimgan wall textile."""
from pathlib import Path
import math
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image, ImageDraw
OUT=Path('public/17')
OUT.mkdir(exist_ok=True,parents=True)
rng=np.random.default_rng(7343)
def begin(n):
    global size,u,v
    size=n
    v,u=np.mgrid[:n,:n]/n
def fb(x,y=None,a=None,b=None):
    a=u if a is None else a
    b=v if b is None else b
    return map_coordinates(rng.normal(size=(y or x,x)),[b*(y or x),a*x],order=2,mode='grid-wrap')
def white():return rng.normal(size=u.shape)
def color(h):return np.array(list(bytes.fromhex(h)))
def save(name,values,q=88):
    if values.ndim==2:values=np.stack([values]*3,-1)
    im=Image.fromarray(np.uint8(np.clip(values,0,255)))
    im.save(OUT/(name+'.jpg'),quality=q,optimize=True,subsampling=0 if name in ['atlas','suzani','chimgan'] else 2)
begin(1024)
# Quarter-sawn grain with pores and shifting cathedrals. UV v follows the boards.
warp=u+.036*fb(6,3)+.002*fb(10,9)+.001*fb(36,16)
a=fb(54,4,warp);b=fb(290,6,warp)
oak=193+10*fb(9,4,warp)+11*a+10*b+6*fb(540,25,warp)+4*white()-12*np.power((1+np.sin(395*warp+2*fb(14,2)))/2,5)-22*(b>1.6)
save('timber',oak,88)
# Boards with 1 mm shadow grooves, laid in a chevron parquet pattern at metre scale.
x=12*(v+u);y=12*(u-v);w=4
row=np.mod(np.floor(x)+np.floor(y),2*w)<w
j=np.where(row,np.floor(y),np.floor(x))
s=np.where(row,x,y)
p=np.where(row,y,x)
c=(p-j);z=((s+j+np.where(row,0,w))%w)/w
random=rng.normal(size=(24,24))
val=random[j.astype(int)%24,np.floor((s+j+np.where(row,0,w))/w).astype(int)%24]
wood=map_coordinates(oak,[(z+val*.31)*1024,(c*.245+val*.713)*1024],order=1,mode='grid-wrap')
wood+=9*val+np.where(row,6,-6)
distance=np.minimum(np.minimum(z,1-z)*4,np.minimum(c,1-c))
wood-=62*np.maximum(0,1-distance/.024)
save('parquet',wood,91)
# Honed limestone.
g=fb(15,8)+.5*fb(22,11)+.5*fb(31,26)
vein=fb(10,9,u+g*.035,v+.13*u)
save('stone',216+vein*9+g*4+4*fb(98,206)+white()*4-21*np.exp(-np.abs(vein-.15)*34)-36*(fb(350,250)>1.86))
begin(512)
save('plaster',228+fb(8)*3+fb(40)*2+white()*3+fb(155)*1.8)
save('boucle',204+17*fb(112)+18*white()+10*np.sin(2*np.pi*113*(u+v))+7*np.sin(2*np.pi*137*(v-u))-24*(fb(158)>1.25),88)
save('flax',219+6*white()+5*fb(10,240)+7*fb(190,4)+7*np.sin(u*2*np.pi*182)+5*np.sin(v*2*np.pi*161),88)
jitter=fb(105,5)*.017+.007*white()
shape=np.abs((u*3)%1-.5)+np.abs(((v+jitter)*2)%1-.5)
idx=(np.floor(shape*11).astype(int)%11)
ik=np.array([color(h) for h in ['bf603a','a34329','eac9a4','f3d9b9','294b49','31403f','e4ab69','cb6743','863d28','e6c49c','ebd0a9']])[idx]
save('atlas',ik+white()[:,:,None]*11,91)
begin(1024)
# Wool field with an inset stepped double border and scrolling embroidered sun wheels.
d=Image.new('RGB',(1024,1024),'#d6c1a6')
dr=ImageDraw.Draw(d)
for edge,width,hex in [(11,6,'907455'),(24,2,'8b6d51'),(32,2,'8b6d51'),(61,2,'a28764'),(67,3,'a28764'),(88,1,'ae9874')]:
    dr.rounded_rectangle([edge,edge,1023-edge,1023-edge],14,outline='#'+hex,width=width)
for i in range(40,1000,24):
    for xx,yy in [(i,46),(i,977),(46,i),(977,i)]:dr.polygon([(xx-6,yy),(xx,yy-6),(xx+6,yy),(xx,yy+6)],fill='#937554')
def mandala(x,y,r,tint):
    def xy(th,rad):return x+math.cos(th)*rad*r,y+math.sin(th)*rad*r
    for rad in (.13,.35,.39,.86,.9):
        a=rad*r
        dr.ellipse((x-a,y-a,x+a,y+a),outline=tint,width=2)
    for i in range(16):
        th=i*math.pi/8
        dr.line([xy(th,.42),xy(th-.132,.6),xy(th,.83),xy(th+.132,.6),xy(th,.42)],fill=tint,width=3)
        dr.line([xy(th,.48),xy(th,.71)],fill=tint,width=3)
        dr.line([xy(th,.13),xy(th,.32)],fill=tint,width=3)
for j in range(4):
    for i in range(4):
        mandala(203+i*206,203+j*206,102,'#b69776' if (i+j)%2 else '#ab8860')
wool=np.asarray(d)*1.+(white()*16+9*fb(110)+11*np.sin(2*np.pi*240*u)*np.sin(2*np.pi*230*v))[:,:,None]
save('suzani',wool,87)
# Hand-defined ridgelines, silk-paper sun, water and ink trees for framed artwork.
d=Image.new('RGB',(1024,1024),'#efd9af');dr=ImageDraw.Draw(d)
dr.ellipse([413,99,821,507],fill='#c44f28')
for j,(col,h) in enumerate([('#d6ad7d',422),('#bd6942',498),('#8d7852',571),('#3a645d',646),('#183d3b',730)]):
    q=np.arange(1024)
    ridge=h+75*np.sin(.0045*q+j*1.04)+46*np.sin(.012*q+.4*j)+17*np.sin(.026*q+j)*np.sin(.015*q)
    ridge+=np.interp(q,np.arange(0,1024,5),rng.normal(0,5,205))
    dr.polygon([(0,1024)]+list(zip(q,ridge))+[(1024,1024)],fill=col)
for i in range(56):
    t=i/55
    x=510+int(135*math.sin(6*t))
    dr.line([x-int(13+170*t),700+i*6,x+int(16+193*t),700+i*6],fill='#c8b083',width=7)
for x in [63,125,140,214,287,795,839,910,940]:
    y=910+rng.integers(-30,30)
    h=rng.integers(124,410)
    dr.rectangle((x-3,y-h,x+3,y),fill='#142928')
    for k in range(85):
        py=y-h+k*h*.009
        length=math.sin(math.pi*k/88)**.6*h*.07
        dr.ellipse([x-length,py,x+length,py+13],fill='#142928')
pigment=fb(60,210)*.003+fb(200,600)*.003
a=np.asarray(d)[np.uint16(np.clip((v+pigment)*1024,0,1023)),np.uint16(np.clip((u+pigment)*1024,0,1023))]
save('chimgan',a.astype(float)+(white()*10+fb(96,320)*7+fb(10)*6)[:,:,None],87)
