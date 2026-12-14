// Bake visibility, a finite angular sun and diffuse sky transport on the
// actual room mesh. Positions are in metres. Light is stored separately
// from all view-dependent shading, textures and camera transforms.
#include <cstdio>
#include <cmath>
#include <vector>
#include <algorithm>
using namespace std;
struct V{
  float x,y,z;
  V operator+(V v)const{return {x+v.x,y+v.y,z+v.z};}
  V operator-(V v)const{return {x-v.x,y-v.y,z-v.z};}
  V operator*(float f)const{return {x*f,y*f,z*f};}
  float operator[](int i)const{return (&x)[i];}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V norm(V a){return a*(1.f/sqrtf(max(.000000001f,dot(a,a))));}
struct Vertex {V p,n;float glow;};
struct Tri{int a,b,c;V p,e,f,mid;};
struct Bound{
  V lo{999,999,999},hi{-999,-999,-999};
  int start=0,end=0,left=0,right=0;
  void expand(V p){lo={min(lo.x,p.x),min(lo.y,p.y),min(lo.z,p.z)};hi={max(hi.x,p.x),max(hi.y,p.y),max(hi.z,p.z)};}
};
vector<Vertex> verts;
vector<Tri> tris;
vector<Bound> tree;
int build(int a,int b){
  Bound box;int id=tree.size();tree.push_back(box);
  for(int i=a;i<b;i++){auto &t=tris[i];box.expand(t.p);box.expand(t.p+t.e);box.expand(t.p+t.f);}
  if(b-a<7){box.start=a;box.end=b;}
  else{
    V d=box.hi-box.lo;int axis=d.x>d.y?0:1;if(d.z>d[axis])axis=2;
    int m=(a+b)/2;
    nth_element(tris.begin()+a,tris.begin()+m,tris.begin()+b,[axis](const Tri&t,const Tri&r){return t.mid[axis]<r.mid[axis];});
    box.left=build(a,m);box.right=build(m,b);
  }
  tree[id]=box;return id;
}
struct Hit{float t=1000,u=0,v=0;int i=-1;};
Hit trace(V o,V d){
  V inv={1.f/(d.x+1e-19f),1.f/(d.y+1e-19f),1.f/(d.z+1e-19f)};
  int stack[64]={0},s=1; Hit h;
  while(s){
    const Bound& b=tree[stack[--s]];
    float l=0,r=h.t;
    for(int k=0;k<3;k++){
      float a=(b.lo[k]-o[k])*inv[k],c=(b.hi[k]-o[k])*inv[k];
      l=max(l,min(a,c));r=min(r,max(a,c));
    }
    if(l>r)continue;
    if(b.left){stack[s++]=b.left;stack[s++]=b.right;continue;}
    for(int i=b.start;i<b.end;i++){
      auto &t=tris[i];V q=cross(d,t.f);float det=dot(q,t.e);
      if(fabs(det)<1e-10)continue;
      V w=o-t.p;float u=dot(q,w)/det;if(u<0||u>1)continue;
      V m=cross(w,t.e);float v=dot(d,m)/det;if(v<0||v+u>1)continue;
      float z=dot(t.f,m)/det;if(z>.0007&&z<h.t)h={z,u,v,i};
    }
  }
  return h;
}
constexpr float pi=3.14159265;
V ray(int j,int count,V normal,V t,V b,float spread=1){
  float r=sqrtf((j+.5f)/count)*spread,phi=2.39996323f*j;
  return t*(cosf(phi)*r)+b*(sinf(phi)*r)+normal*sqrtf(1-r*r);
}
V side(V n){return norm(cross(n,abs(n.y)<.86?V{0,1,0}:V{1,0,0}));}
int main(int argc,char**argv){
  FILE *src=fopen(argv[1],"rb");int n,m;fread(&n,4,1,src);fread(&m,4,1,src);
  verts.resize(n);fread(verts.data(),sizeof(Vertex),n,src);
  for(int i=0;i<m;i++){
    Tri t;fread(&t,4,3,src);t.p=verts[t.a].p;t.e=verts[t.b].p-t.p;t.f=verts[t.c].p-t.p;t.mid=t.p+(t.e+t.f)*(1.f/3);tris.push_back(t);
  }
  fclose(src);build(0,m);
  const V sun=norm({-1,.68f,-.38f}),sx=side(sun),sy=cross(sun,sx);
  vector<V> lighting(n),bounce(n);
  fprintf(stderr,"Daylight cache: %d vertices / %d triangles\n",n,m);
  #pragma omp parallel for schedule(dynamic,64)
  for(int i=0;i<n;i++){
    auto v=verts[i];V o=v.p+v.n*.004f,x=side(v.n),y=cross(v.n,x);
    float visibility=0,sky=0,illum=0;
    constexpr int N=120;
    for(int j=0;j<N;j++){
      V d=ray(j,N,v.n,x,y);auto h=trace(o,d);
      visibility+=min(1.f,h.t/.82f)/N;
      if(h.i<0)sky+=(.83f+.51f*d.y)/N;
      else illum+=verts[tris[h.i].a].glow*.9/N;
    }
    float noon=0;
    if(dot(v.n,sun)>0){
      for(int j=0;j<24;j++)if(trace(o,ray(j,24,sun,sx,sy,.047)).i<0)noon+=dot(v.n,sun)/24;
    }
    float spread=.10f+.155f*expf(-v.p.z*.74f)+.05f*expf(-v.p.x*.73f);
    float occlusion=powf(visibility,.83);
    lighting[i]=V{.040,.034,.029}+V{1.06f,.98f,.88f}*(spread*occlusion)+V{1.07f,1.23f,1.42f}*(sky*2.65f)
      +V{1.f,.77f,.46f}*((noon*2.36f)+v.glow*1.5f+illum);
  }
  #pragma omp parallel for schedule(dynamic,64)
  for(int i=0;i<n;i++){
    auto v=verts[i];V o=v.p+v.n*.004f,x=side(v.n),y=cross(v.n,x),sum={0,0,0};
    constexpr int N=84;
    for(int j=0;j<N;j++){
      auto h=trace(o,ray(j,N,v.n,x,y));
      if(h.i<0)continue;
      auto &t=tris[h.i];V energy=lighting[t.a]*(1-h.u-h.v)+lighting[t.b]*h.u+lighting[t.c]*h.v;
      sum=sum+energy*(min(1.f,h.t/.50f)/N);
    }
    bounce[i]=lighting[i]+V{sum.x*.545f,sum.y*.477f,sum.z*.412f};
  }
  FILE* out=fopen(argv[2],"wb");
  for(auto v:bounce)for(int k=0;k<3;k++){
    float c=v[k]*(k==2?1.32f:k==1?1.24f:1.20f);
    fputc((int)(min(1.f,sqrtf(c*.25f))*255+.49f),out);
  }
  fclose(out);
}
