@group(2) @binding(0) var riverBed:texture_2d<f32>;
@group(2) @binding(1) var reflectionMap:texture_2d<f32>;
@group(2) @binding(2) var waveDetail:texture_2d_array<f32>;
struct River {
    @location(0) color:vec4f,
    @builtin(frag_depth) depth:f32
}
fn flow(xz:vec2f)->vec3f{
    let t=f.time;
    let a=textureSample(waveDetail,linearRepeat,xz*.064+t*vec2f(.017,-.0048),15).rg-.5;
    let b=textureSample(waveDetail,linearRepeat,xz.yx*.218+t*vec2f(.027,.022),15).rg-.5;
    let c=textureSample(waveDetail,linearRepeat,xz*.029-t*vec2f(.009,.00053),15).rg-.5;
    let d=textureSample(waveDetail,linearRepeat,xz.yx*.657+t*vec2f(.044,-.018),15).rg-.5;
    let breeze=textureSampleLevel(noises,linearRepeat,xz*.072+t*vec2f(-.007,.002),0.).rg;
    let swell=.63+.52*breeze.y;
    let bump=(a*.094+b.yx*.067+c*.134+d*.047)*swell*(1.+f.storm*1.316);
    return normalize(vec3f(bump.x,1.,bump.y));
}
fn mirrored(plane:vec3f,r:vec3f,eyeDist:f32)->vec3f{
    let start=project(f.mirror*vec4f(plane,1.));
    let initial=textureSampleLevel(reflectionMap,linearEdge,start,0.);
    // Waves close to a bridge pier produce less image displacement than
    // the same waves in open water below a distant mountain.
    let travel=select(128.,max(.089,initial.a-eyeDist),initial.a>.002);
    let uv=project(f.mirror*vec4f(plane+r*travel,1.));
    let read=textureSampleLevel(reflectionMap,linearEdge,uv,0.);
    let fade=1.-smoothstep(.45,.498,max(abs(uv.x-.5),abs(uv.y-.5)));
    let weight=fade*smoothstep(0.,.65*eyeDist,read.a);
    let cloud=skyAt(r);
    return mix(cloud.rgb,read.rgb,weight);
}
fn riverLight(p:vec3f,n:vec3f,v:vec3f,bed:vec3f,uv:vec2f,d:f32)->vec3f{
    let r=reflect(-v,n);
    let incident=saturate(dot(n,v));
    let t=refract(-v,n,1./1.333);
    // Reproject a refracted view ray against the opaque depth field twice.
    // Disoccluded edges fall back to the straight view through the water.
    var u=uv;
    var bottom=bed;
    for(var i=0;i<2;i++){
        let travelled=clamp(bottom.y/min(-.025,t.y),.01,13.);
        let q=project(f.vp*vec4f(p+t*travelled,1.));
        if(!inside(q,.002)){break;}
        let h=depth(q);
        let samplePoint=unproject(q,h);
        if(h==0.||samplePoint.y>-.003){break;}
        bottom=samplePoint;u=q;
    }
    let dist=clamp(length(p-bottom),.012,25.);
    let absorb=exp(-dist*vec3f(.823,.382,.269));
    let mud=textureSampleLevel(riverBed,linearEdge,u,0.).rgb;
    let sunlight=sunVisibility(p,vec3f(0.,1.,0.),d)*cloudShade(p);
    let radiance=f.direct*sunlight;
    let depths=vec3f(.033,.078,.061)*(f.sky*1.42+.029+radiance*.126+f.flash*.43);
    let water=mix(depths,mud*.91,absorb);
    let low=textureSampleLevel(noises,linearRepeat,p.xz*.354+vec2f(-f.time*.025,.005),0.);
    let foam=(1.-smoothstep(.032,.612,dist*.81+low.y*.11))*smoothstep(.53,.74,low.b+.37*(low.r-.5));
    let albedo=mix(water,(f.sky+.263*radiance)*.73,foam*.789);
    let exterior=mirrored(p,r,d);
    let F=liquidFresnel(incident);
    let f0=vec3f(.02037);
    var sum=mix(albedo,exterior,F*(1.-foam));
    sum+=min(vec3f(11.),specular(n,f.sun,v,f0,.092+f.storm*.074)*radiance);
    if(d<45.){
        for(var i=0;i<i32(f.lights);i++){
            let l=lanterns[i*2];
            let delta=l.xyz-p;
            let d2=dot(delta,delta);
            if(d2>=l.w){continue;}
            let beam=lanterns[i*2+1].rgb*square(1.-d2/l.w)/(.28+d2);
            sum+=beam*min(vec3f(1.9),specular(n,normalize(delta),v,f0,.203)+vec3f(.006));
        }
    }
    let mist=haze(p,d,-v,textureSampleLevel(occTex,linearEdge,uv,0.).ba);
    return sum*mist.w+mist.rgb;
}
@fragment fn crossWater(s:Screen)->River {
    let at=vec2i(s.p.xy);
    let z=textureLoad(depthTex,at,0);
    let below=unproject(s.uv,z);
    let straight=textureLoad(riverBed,at,0);
    if(z==0.||below.y>=0.){return River(straight,z);}
    let v=normalize(f.eye-below);
    let d=f.eye.y/max(.000001,v.y);
    let p=f.eye-v*d;
    if(abs(p.x)>574.||p.z< -159.||p.z>218.){return River(straight,z);}
    let wave=flow(p.xz);
    let color=riverLight(p,wave,v,below,s.uv,d);
    let q=f.vp*vec4f(p,1.);
    return River(vec4f(color,1.),q.z/q.w);
}
