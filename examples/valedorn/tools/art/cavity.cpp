// Short-range ambient transport on articulated meshes, in metres.
// Read the packed 32-byte vertices and 32-bit indices from the Blender
// exporter. Change only the ambient byte. This leaves UVs and seams intact.
#include "trace.h"
#include <atomic>
#include <cstdio>
#include <cstdint>
#include <thread>
struct Vertex {
    Vec p;
    int8_t x,y,z,wind;
    float u,v;
    uint8_t r,g,b,ambient,material,a,bone,mix;
};
static_assert(sizeof(Vertex)==32);
int main(){
    uint32_t sizes[3];
    if(fread(sizes,4,3,stdin)!=3)return 1;
    const int count=sizes[0],indices=sizes[1],steps=sizes[2];
    float scale;
    if(fread(&scale,4,1,stdin)!=1||count<1||indices%3||steps<1)return 1;
    std::vector<Vertex> vertices(count);
    std::vector<uint32_t> id(indices);
    if(fread(vertices.data(),32,count,stdin)!=size_t(count)||
       fread(id.data(),4,indices,stdin)!=size_t(indices))return 1;
    std::vector<Vec> kernel(steps);
    for(int i=0;i<steps;i++){
        const float az=i*2.39996323f,u=(i+.5f)/steps;
        kernel[i]={sqrtf(u)*cosf(az),sqrtf(u)*sinf(az),sqrtf(1.f-u)};
    }
    for(int i=0;i<indices;i+=3){
        const auto &p=vertices[id[i]],&q=vertices[id[i+1]],&r=vertices[id[i+2]];
        if((p.material>=32&&p.material<56)||(p.material>=67&&p.material<=69)||p.material==135||p.material==136)continue; // Alpha-masked cards
        geometry.push_back(Tri{p.p,q.p,r.p,0.f});
    }
    partition(0,geometry.size());
    std::vector<float> direct(count),smoothed(count,0),weights(count,0);
    std::atomic<int> next{0};
    std::vector<std::thread> workers;
    for(int n=0;n<6;n++)workers.emplace_back([&]{
        for(;;){
            int first=next.fetch_add(32);
            if(first>=count)break;
            for(int i=first;i<min(first+32,count);i++){
                auto& v=vertices[i];
                const Vec q={float(v.x),float(v.y),float(v.z)};
                const auto kind=v.material;
                if(q.dot(q)<1||kind==121||kind==122||kind==124||kind==21)continue;
                const bool hair=kind==117||(kind>=134&&kind<=136)||kind==27||(kind>=67&&kind<=69);
                const bool face=(kind>=56&&kind<=59)||(kind>=154&&kind<=157)||kind==115||kind==116||kind==25;
                const float radius=(hair?.041f:face?.067f:.148f)*scale;
                const float epsilon=(hair||face?.00047f:.00113f)*scale;
                const auto normal=q.normal();
                const auto a=normal.cross(fabs(normal.y)<.955?Vec{0,1,0}:Vec{1,0,0}).normal();
                const auto b=normal.cross(a);
                Point p={v.p+normal*epsilon,radius};
                float occlusion=0;
                for(const auto& k:kernel){
                    const auto d=a*k.x+b*k.y+normal*k.z;
                    float h=trace(p,d,epsilon*.436f)/radius;
                    occlusion+=(1.f-h)*(1.f-.324f*h);
                }
                const float strength=hair?.741f:face?.69f:.842f;
                direct[i]=occlusion*strength/steps;
            }
        }
    });
    for(auto& w:workers)w.join();
    // Filter on the mesh without blurring between unrelated surface layers.
    for(int j=0;j<indices;j+=3)for(int k=0;k<3;k++){
        const int a=id[j+k],b=id[j+(k+1)%3];
        const auto delta=vertices[a].p-vertices[b].p;
        const float w=1.f/(1.f+delta.dot(delta)*3255.f/(scale*scale));
        smoothed[a]+=direct[b]*w;smoothed[b]+=direct[a]*w;
        weights[a]+=w;weights[b]+=w;
    }
    for(int i=0;i<count;i++){
        auto& v=vertices[i];
        const float occlusion=.666f*direct[i]+.334f*(direct[i]+smoothed[i])/(1+weights[i]);
        v.ambient=uint8_t(v.ambient*(1.f-occlusion)+.5f);
    }
    if(fwrite(vertices.data(),32,count,stdout)!=size_t(count))return 1;
}
