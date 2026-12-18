// Radiative transfer through Ashwing's exhalation. March in the frame of
// the jet, accumulating emitted radiance and extinction up to opaque depth.
@group(1) @binding(0) var plume:texture_3d<f32>;
@group(1) @binding(1) var stopDepth:texture_depth_2d;
fn jetSpace(p:vec3f)->vec3f{
    let along=f.flame.xy;
    return vec3f(dot(p.xz,vec2f(along.y,-along.x)),p.y,dot(p.xz,along));
}
fn torch(u:vec3f,t:f32)->vec2f{
    // Large eddies roll towards the tip. Fine filaments travel faster near
    // the hotter axis, and buoyancy lifts the wide end back off the ground.
    let r=.177+u.z*.14;
    let h=.093*(u.z-.026*u.z*u.z);
    let cell=vec3f(u.x,u.y+h,u.z);
    let p=cell*vec3f(.183,.183,.094)-vec3f(0.,t*.12,t*1.131);
    let n=textureSampleLevel(plume,linearRepeat,p,0.);
    let a=cell.xy/r+(n.yz-.5)*.593;
    let radius=length(a);
    let swirl=p*2.143+vec3f(n.yz-.5,n.x+t*.48)*.26;
    let c=textureSampleLevel(plume,linearRepeat,swirl,0.);
    let w=textureSampleLevel(plume,linearRepeat,swirl*2.563+c.yzw*.153,0.);
    let ridges=abs(c.w-.531)*1.6+abs(n.y-.498)*1.21;
    let turbulence=(n.x-.5)*1.157+(c.y-.5)*.969+(w.z-.5)*.794-ridges*.394;
    let heat=1.093-radius*.912+turbulence-smoothstep(6.,16.,u.z)*.364;
    let skin=saturate(.997-radius*.584+turbulence);
    return vec2f(heat,skin);
}
override REDUCED:bool=false;
@fragment fn kindle(s:Screen)->@location(0) vec4f{
    let origin=jetSpace(f.eye-f.breath.xyz);
    let ray=normalize(unproject(s.uv,.5)-f.eye);
    let d=jetSpace(ray);
    let width=.45+3.26*f.breath.w;
    let cap=.34+15.47*f.breath.w;
    // Clip the view ray to the finite extent of the burst.
    let invD=sign(d)/max(abs(d),vec3f(.00001));
    let lo=(vec3f(-width,-width-.93,0.)-origin)*invD;
    let hi=(vec3f(width,width,cap)-origin)*invD;
    let entry=min(lo,hi);let exit=max(lo,hi);
    let start=max(.076,max(entry.x,max(entry.y,entry.z)));
    var end=min(exit.x,min(exit.y,exit.z));
    if(start>=end){return vec4f(0.);}
    let offset=vec2i(i32(f.tick)%2,(i32(f.tick)/2)%2);
    let at=select(vec2i(s.p.xy),2*vec2i(s.p.xy)+offset,REDUCED);
    let z=textureLoad(stopDepth,at,0);
    if(z>0.){end=min(end,distance(unproject(s.uv,z),f.eye));}
    if(start>=end){return vec4f(0.);}
    let stepCount=select(24,34,f.quality>.899);
    let stride=(end-start)/f32(stepCount);
    let jitter=.047+.906*hash(s.p.xy+vec2f(.229,.776)*f.tick);
    let first=origin+d*(start+jitter*stride);
    var opacity=0.;
    var light=vec3f(0.);
    for(var i=0;i<stepCount;i++){
        let u=first+d*(stride*f32(i));
        let r=.284+u.z*.252;
        if(abs(u.x)>r||abs(u.y+.06*u.z)>r){continue;}
        let cell=torch(u,f.flame.z);
        let rim=1.-smoothstep(.78*cap,cap,u.z);
        let k=saturate(cell.x*rim);
        let soot=cell.y*rim;
        if(k+soot<.013){continue;}
        let density=(k*3.47+soot*1.039)*f.breath.w;
        let absorb=1.-exp(-density*stride);
        let scatter=vec3f(.074,.051,.038)*(.17+.76*f.day);
        let hot=vec3f(7.16,1.457,.068)*saturate(k*1.596)*vec3f(1.,k,k*k);
        let white=vec3f(7.17,4.362,1.293)*pow(k,4.127);
        let emissive=hot+white;
        light+=(1.-opacity)*absorb*(scatter+emissive);
        opacity+=(1.-opacity)*absorb;
        if(opacity>.985){break;}
    }
    return vec4f(light,opacity);
}
