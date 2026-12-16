#include "../studio/visibility.hpp"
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
