// Static omnidirectional shadow maps for candles, torches and fires.
// Coordinates in the architecture dump are ordered X, Z, Y. Octahedral
// decoding here is the inverse of encode() in frame.wgsl, which uses X,Y,Z.
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <vector>
#include <zlib.h>
using std::min;
using std::max;
constexpr int n=192;
#include "trace.h"
template<typename T> std::vector<T> read(const char* name){
    auto f=fopen(name,"rb");if(!f){perror(name);exit(1);}
    fseek(f,0,SEEK_END);const size_t len=ftell(f)/sizeof(T);rewind(f);
    std::vector<T> list(len);
    if(fread(list.data(),sizeof(T),len,f)!=len)exit(2);
    fclose(f);
    return list;
}
Vec direction(int i,int j){
    const float u=(i+.5f)*(2.f/n)-1.f,v=(j+.5f)*(2.f/n)-1.f;
    const float w=1.f-std::abs(u)-std::abs(v);
    const float fold=max(0.f,-w);
    return Vec{u-std::copysign(fold,u),std::abs(w)<1e-7f?1e-7f:w,v-std::copysign(fold,v)}.normal();
}
int main(){
    const auto emitters=read<Point>("output/art/lamps.bin");
    geometry=read<Tri>("output/art/facades.bin");
    partition(0,(int)geometry.size());
    std::vector<Vec> directions(n*n);
    for(int y=0;y<n;y++)for(int x=0;x<n;x++)directions[n*y+x]=direction(x,y);
    std::vector<uint8_t> data(n*n*emitters.size());
    std::atomic<int> next{0};
    std::vector<std::thread> workers;
    for(int i=0;i<6;i++)workers.emplace_back([&]{
        for(;;){
            int k=next++;
            if(k>=(int)emitters.size())break;
            auto l=emitters[k];
            for(int j=0;j<n*n;j++){
                const float d=trace(l,directions[j]);
                data[k*n*n+j]=uint8_t(min(255.f,std::ceil(255*d/l.range)));
            }
        }
    });
    for(auto& w:workers)w.join();
    auto f=gzopen("public/land/lamps.gz","wb8");
    if(!f)return 1;
    const uint32_t head[2]={n,(uint32_t)emitters.size()};
    gzwrite(f,head,8);
    gzwrite(f,emitters.data(),sizeof(Point)*emitters.size());
    gzwrite(f,data.data(),data.size());
    if(gzclose(f)!=Z_OK)return 2;
    printf("%zu lights, %zu shadow rays\n",emitters.size(),data.size());
}
