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
