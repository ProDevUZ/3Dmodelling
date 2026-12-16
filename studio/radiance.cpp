#include "visibility.hpp"
#include <array>
using Spectrum = array<V,3>;
// Reuse each visibility sample for all three light rigs. Values stored in
// the GLB are sqrt(irradiance/6), not a view or a camera-dependent texture.
float sun(V o,V n,V d,float spread){
    d=norm(d);float k=dot(n,d);
    if(k<=0)return 0;
    auto a=side(d),b=cross(d,a);
    float strength=0;
    for(int j=0;j<20;j++)if(trace(o,ray(j,20,d,a,b,spread)).i<0)strength+=k/20;
    return strength;
}
float lamp(V o,V normal,V source,float energy,float size){
    auto r=source-o;
    float dist=dot(r,r),k=max(.0f,dot(norm(r),normal));
    return k*energy/(dist+size*size);
}
int main(int argc,char**argv){
  FILE *src=fopen(argv[1],"rb");int n,m;fread(&n,4,1,src);fread(&m,4,1,src);
  verts.resize(n);fread(verts.data(),sizeof(Vertex),n,src);
  for(int i=0;i<m;i++){
    Tri t;fread(&t,4,3,src);t.p=verts[t.a].p;t.e=verts[t.b].p-t.p;t.f=verts[t.c].p-t.p;t.mid=t.p+(t.e+t.f)*(1.f/3);tris.push_back(t);
  }
  fclose(src);build(0,m);
  vector<Spectrum> direct(n),gi(n);
  fprintf(stderr,"Studio %d verts, %d shadow triangles\n",n,m);
  #pragma omp parallel for schedule(dynamic,64)
  for(int i=0;i<n;i++){
    auto v=verts[i];V o=v.p+v.n*.0025f,x=side(v.n),y=cross(v.n,x);
    float vis=0,sky=0,em=0;
    constexpr int N=112;
    for(int j=0;j<N;j++){
      V d=ray(j,N,v.n,x,y);auto h=trace(o,d);
      vis+=min(1.f,h.t/.67f)/N;
      if(h.i<0)sky+=(.84f+.51f*d.y)/N;
      else em+=verts[tris[h.i].a].glow*.5/N;
    }
    float a=sun(o,v.n,{-1,.72,-.41},.044),b=sun(o,v.n,{-1,.32,.19},.032);
    float spread=.105f+.16f*expf(-v.p.z*.74f)+.068f*expf(-v.p.x*.73f);
    float ao=powf(vis,.78);
    float lights=lamp(o,v.n,{1.79,2.19,2.09},1.98,.76)+lamp(o,v.n,{.45,1.39,4.086},.38,.369)
        +lamp(o,v.n,{2.21,2.32,1.51},.47,.61)+lamp(o,v.n,{4.12,2.58,2.07},.862,.61)
        +lamp(o,v.n,{1.295,2.21,4.097},.39,.45)+lamp(o,v.n,{3.125,2.21,4.097},.39,.45);
    float hall=lamp(o,v.n,{4.96,2.775,5.757},1.54,1.1);
    float cove=expf(-5*abs(o.y-2.81f))*expf(-2.8f*max(.0f,min(min(o.x-.26f,4.55f-o.x),min(o.z-.23f,4.32f-o.z))));
    float living= o.z<4.5f?1.f:.07f;
    float indoor=(lights*living+hall*(1.06f-living)+.54f*cove)*ao;
    float glow=v.glow+em;
    direct[i][0]=V{.023,.021,.02}+V{1.17,1.12,1.01}*(ao*spread)+V{1.16,1.383,1.64}*(sky*2.31f)
      +V{1,.835,.558}*(a*2.87f)+V{1,.73,.45}*(.14f*indoor+.8f*glow+.24f*hall*ao);
    direct[i][1]=V{.027,.02,.02}+V{1.1,.83,.68}*(ao*spread*.66f)+V{1.18,1.13,1.32}*(sky*1.58f)
      +V{1,.515,.229}*(b*4.77f)+V{1,.61,.31}*(.327f*indoor+glow+.24f*hall*ao);
    direct[i][2]=V{.015,.012,.014}+V{.055,.045,.052}*ao+V{.14,.295,.91}*(sky*.77f)
      +V{1,.522,.219}*(indoor*1.52f+glow*1.78f);
  }
  #pragma omp parallel for schedule(dynamic,64)
  for(int i=0;i<n;i++){
    auto v=verts[i];V o=v.p+v.n*.0025f,x=side(v.n),y=cross(v.n,x);
    Spectrum sum{};
    constexpr int N=64;
    for(int j=0;j<N;j++){
      auto h=trace(o,ray(j,N,v.n,x,y));
      if(h.i<0)continue;
      auto &t=tris[h.i];
      for(int k=0;k<3;k++){
        auto energy=direct[t.a][k]*(1-h.u-h.v)+direct[t.b][k]*h.u+direct[t.c][k]*h.v;
        sum[k]=sum[k]+energy*(min(1.f,h.t/.51f)/N);
      }
    }
    for(int k=0;k<3;k++)gi[i][k]=direct[i][k]+V{sum[k].x*.473f,sum[k].y*.417f,sum[k].z*.391f};
  }
  FILE* out=fopen(argv[2],"wb");
  for(auto &r:gi)for(auto v:r)for(int k=0;k<3;k++)
    fputc((int)(min(1.f,sqrtf(v[k]/6.f))*255+.49f),out);
  fclose(out);
}
