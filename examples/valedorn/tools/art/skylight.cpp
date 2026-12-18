// Bake bent sky directions at 75 cm intervals. Source coordinates use x,z,y
// so the first two axes also address the map of rain intersections.
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <thread>
#include <vector>
#include <zlib.h>

using u8=uint8_t;
using u16=uint16_t;
using std::min;
using std::max;
constexpr int X=256,Y=224,Z=64,R=4096,S=3,W=X*S,H=Y*S,D=Z*S;
constexpr int count=W*H*D;
constexpr float origin[]={-96,-117,2};
static u16 roofs[R*R];
static u8 surface[count],distanceField[count];
static int highest[W*H];
struct Point{float q[3];};
struct Triangle{Point v[3];float reflect;};
struct Sample{u8 v,x,y,b;};
static Sample sky[X*Y*Z],soft[X*Y*Z];
inline int cell(int x,int y,int z){return x+W*(y+H*z);}
inline int probe(int x,int y,int z){return x+X*(y+Y*z);}
inline bool outside(int x,int y,int z){
  return (unsigned)x>=W||(unsigned)y>=H||(unsigned)z>=D;
}
float bounds(float v){return std::clamp(v,0.f,1.f);}
int byte(float v){return int(.5f+255*bounds(v));}

template<bool rain> void raster(const Triangle& tri,int a,int b,int h){
  constexpr int dims[3]={W,H,D};
  constexpr int strides[3]={1,W,W*H};
  int u=rain?R:dims[a],v=rain?R:dims[b];
  const float ox=rain?-512:origin[a],oy=rain?-512:origin[b];
  const auto A=tri.v[0].q,B=tri.v[1].q,C=tri.v[2].q;
  const float x=(A[a]-ox)*4-.5f,y=(A[b]-oy)*4-.5f;
  const float ax=(B[a]-A[a])*4,ay=(B[b]-A[b])*4;
  const float bx=(C[a]-A[a])*4,by=(C[b]-A[b])*4;
  const float det=ax*by-ay*bx;
  if(fabsf(det)<.004f)return;
  const int x0=max(0,(int)ceilf(x+min(0.f,min(ax,bx))));
  const int y0=max(0,(int)ceilf(y+min(0.f,min(ay,by))));
  const int x1=min(u-1,(int)floorf(x+max(0.f,max(ax,bx))));
  const int y1=min(v-1,(int)floorf(y+max(0.f,max(ay,by))));
  const float k=1.f/det;
  for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){
    const float p=((i-x)*by-(j-y)*bx)*k;
    const float q=((j-y)*ax-(i-x)*ay)*k;
    if(min(p,q)<-.0001f||p+q>1.0001f)continue;
    const float alt=A[h]+(B[h]-A[h])*p+(C[h]-A[h])*q;
    if constexpr(rain){
      const int o=i+j*R;
      roofs[o]=max(roofs[o],(u16)std::clamp(int(alt*64+4096.5f),0,65535));
    }else{
      const int level=(int)floorf((alt-origin[h])*4);
      if((unsigned)level>=(unsigned)dims[h])continue;
      const int o=i*strides[a]+j*strides[b]+level*strides[h];
      surface[o]=max(surface[o],u8(byte(tri.reflect)));
      highest[o%(W*H)]=max(highest[o%(W*H)],o/(W*H));
    }
  }
}

void voxelise(){
  FILE *input=fopen("output/art/facades.bin","rb");
  if(!input){perror("run node tools/art/architecture.mjs");exit(2);}
  Triangle t;
  while(fread(&t,sizeof(t),1,input)==1){
    raster<true>(t,0,1,2);
    raster<false>(t,0,1,2);
    raster<false>(t,0,2,1);
    raster<false>(t,1,2,0);
  }
  fclose(input);
}

// Distance in the L1 norm gives a cheap conservative empty-space bound.
void propagate(){
  for(int i=0;i<count;i++)distanceField[i]=surface[i]?0:180;
  for(int stride:{1,W,W*H}){
    for(int i=stride;i<count;i++)distanceField[i]=min(distanceField[i],(u8)(distanceField[i-stride]+1));
    for(int i=count-1-stride;i>=0;i--)distanceField[i]=min(distanceField[i],(u8)(distanceField[i+stride]+1));
  }
}
struct Ray{float x,y,z,step;};
constexpr int rays=96;
Ray hemi[rays];
Sample trace(int a,int b,int c){
  const int px=a*S+1,py=b*S+1,pz=c*S+1;
  float vis=0,dx=0,dy=0,bounce=0;
  int index=cell(px,py,pz);
  if(distanceField[index]>141)return {255,128,128,0};
  if(surface[index])return {0,0,0,0};
  for(const Ray& r:hemi){
    float exposure=1;
    float t=.88f;
    while(t<122){
      const int x=(int)(px+.5f+t*r.x),y=(int)(py+.5f+t*r.y),z=(int)(pz+.5f+t*r.z);
      if(outside(x,y,z))break;
      const int at=cell(x,y,z);
      const int steps=distanceField[at];
      if(steps==0){
        const float fade=bounds((t-63.f)/59.f);
        exposure=fade*fade*(3.f-2.f*fade);
        const float depth=max(0,highest[x+W*y]-z);
        const float bleed=bounds((t-1.1f)*.088f);
        bounce+=surface[at]*(1.f-exposure)*(.23f+.77f*bleed)/(255.f*(1.f+.038f*depth));
        break;
      }
      t+=max(.807f,(steps-1.52f)*r.step);
    }
    const float e=exposure*(.576f+.848f*r.z);
    vis+=e;dx+=r.x*e;dy+=r.y*e;
  }
  return {(u8)byte(vis/rays),(u8)byte(.5f+dx*(1.75f/rays)),(u8)byte(.5f+dy*(1.75f/rays)),(u8)byte(bounce*(2.1f/rays))};
}

void integrate(){
  for(int k=0;k<rays;k++){
    const float z=(k+.5f)/rays,phi=k*2.39996323f;
    const float r=sqrtf(1-z*z),x=r*cosf(phi),y=r*sinf(phi);
    hemi[k]={x,y,z,1.f/(fabsf(x)+fabsf(y)+z)};
  }
  std::atomic_int row{0};
  std::vector<std::thread> workers;
  for(int w=0;w<7;w++)workers.emplace_back([&]{
    for(;;){
      int r=row++;
      if(r>=Y*Z)return;
      for(int x=0;x<X;x++)sky[x+r*X]=trace(x,r%Y,r/Y);
    }
  });
  for(auto& w:workers)w.join();
}
void smooth(){
  // Dilate into occupied cells before trilinear sampling on the GPU.
  for(int z=0;z<Z;z++)for(int y=0;y<Y;y++)for(int x=0;x<X;x++){
    int values[4]={0},weight=0;
    for(int i=max(0,x-1);i<=min(x+1,X-1);i++)
    for(int j=max(0,y-1);j<=min(y+1,Y-1);j++)
    for(int k=max(0,z-1);k<=min(z+1,Z-1);k++){
      auto p=sky[probe(i,j,k)];
      if(p.x==0&&p.y==0)continue;
      int w=(x==i?5:1)*(y==j?5:1)*(z==k?7:1);
      weight+=w;
      values[0]+=p.v*w;values[1]+=p.x*w;values[2]+=p.y*w;values[3]+=p.b*w;
    }
    auto val=[&](int k)->u8{return (values[k]+weight/2)/weight;};
    soft[probe(x,y,z)]=weight?Sample{val(0),val(1),val(2),val(3)}:Sample{0,128,128,0};
  }
}
void save(const char* path,const void* data,int size){
  auto out=gzopen(path,"wb6");
  if(!out||gzwrite(out,data,size)!=size||gzclose(out)!=Z_OK){perror(path);exit(3);}
  printf("wrote %s\n",path);fflush(stdout);
}
int main(){
  voxelise();
  save("public/land/roofs.gz",roofs,sizeof(roofs));
  propagate();integrate();smooth();
  save("public/land/irradiance.gz",soft,sizeof(soft));
  return 0;
}
