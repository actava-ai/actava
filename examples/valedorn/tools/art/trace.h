#pragma once
// A median split BVH shared by the static lighting and ambient bakes.
#include <algorithm>
#include <cmath>
#include <vector>
using std::max;
using std::min;
struct Vec {
    float x,y,z;
    float at(int i)const{return i==0?x:i==1?y:z;}
    Vec operator+(Vec b)const{return {x+b.x,y+b.y,z+b.z};}
    Vec operator*(float t)const{return {x*t,y*t,z*t};}
    Vec operator-(Vec b)const{return {x-b.x,y-b.y,z-b.z};}
    Vec cross(Vec b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
    float dot(Vec b)const{return x*b.x+y*b.y+z*b.z;}
    Vec normal()const{
        const float k=1.f/std::sqrt(dot(*this));
        return {x*k,y*k,z*k};
    }
};
struct Point {Vec p;float range;};
struct Tri {Vec a,b,c;float reflect;};
struct Node {
    Vec lo={1e6,1e6,1e6},hi={-1e6,-1e6,-1e6};
    int first=0,end=0,left=-1,right=-1;
    void add(Vec v){
        lo={min(lo.x,v.x),min(lo.y,v.y),min(lo.z,v.z)};
        hi={max(hi.x,v.x),max(hi.y,v.y),max(hi.z,v.z)};
    }
};
std::vector<Node> tree;
std::vector<Tri> geometry;
int partition(int start,int end){
    const int id=(int)tree.size();
    tree.emplace_back();
    Node b;
    for(int j=start;j<end;j++){
        auto& t=geometry[j];
        b.add(t.a);b.add(t.b);b.add(t.c);
    }
    if(end-start<=8){
        b.first=start;b.end=end;
        for(int j=start;j<end;j++){
            auto& t=geometry[j];
            t.b=t.b-t.a;t.c=t.c-t.a;
        }
    }else{
        const Vec span=b.hi-b.lo;
        const int axis=span.x>span.y?(span.x>span.z?0:2):(span.y>span.z?1:2);
        auto center=[axis](const Tri& t){return t.a.at(axis)+t.b.at(axis)+t.c.at(axis);};
        const int middle=(start+end)>>1;
        std::nth_element(geometry.begin()+start,geometry.begin()+middle,geometry.begin()+end,
            [center](const Tri& l,const Tri& r){return center(l)<center(r);});
        b.left=partition(start,middle);
        b.right=partition(middle,end);
    }
    tree[id]=b;
    return id;
}
inline bool test(const Node& box,Vec inverse,Vec pos,float end,float start){
    const auto a=box.lo-pos,b=box.hi-pos;
    const float x=a.x*inverse.x,y=a.y*inverse.y,z=a.z*inverse.z;
    const float u=b.x*inverse.x,v=b.y*inverse.y,w=b.z*inverse.z;
    const float enter=max(min(x,u),max(min(y,v),min(z,w)));
    const float leave=min(max(x,u),min(max(y,v),max(z,w)));
    return max(start,enter)<=min(leave,end);
}
float trace(Point light,Vec ray,float start=.188f){
    Vec inv={1.f/ray.x,1.f/ray.y,1.f/ray.z};
    int stack[64]={0},size=1;
    float end=light.range;
    while(size){
        const Node& node=tree[stack[--size]];
        if(!test(node,inv,light.p,end,start))continue;
        if(node.left>=0){
            stack[size++]=node.left;stack[size++]=node.right;
            continue;
        }
        for(int i=node.first;i<node.end;i++){
            const Tri& t=geometry[i];
            const Vec p=ray.cross(t.c),h=light.p-t.a;
            float det=t.b.dot(p);
            if(std::abs(det)<1e-8f)continue;
            const float k=1.f/det,u=h.dot(p)*k;
            if(u<0||u>1)continue;
            Vec q=h.cross(t.b);
            const float v=ray.dot(q)*k;
            if(v<0||u+v>1)continue;
            const float d=t.c.dot(q)*k;
            if(d>start&&d<end)end=d;
        }
    }
    return end;
}
