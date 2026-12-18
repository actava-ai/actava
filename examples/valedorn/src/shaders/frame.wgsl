const PI=3.14159265359;
const TAU=6.28318530718;
struct Frame {
    vp:mat4x4f,
    inv:mat4x4f,
    prev:mat4x4f,
    shadow:array<mat4x4f,3>,
    eye:vec3f, time:f32,
    sun:vec3f, rain:f32,
    direct:vec3f, wet:f32,
    sky:vec3f, day:f32,
    size:vec2f, pixel:vec2f,
    forward:vec3f, exposure:f32,
    gust:f32, storm:f32, flash:f32, tick:f32,
    history:f32, lights:f32, quality:f32, damage:f32,
    player:vec3f, contacts:f32,
    horse:vec3f, lastTime:f32,
    mirror:mat4x4f,
    subject:vec3f, focus:f32,
    squareVP:mat4x4f,
    puddles:f32, focalPixels:f32, accumulation:f32, sills:f32,
    probeVP:mat4x4f,
    capture:vec3f, localWeight:f32,
    bolt:vec3f, oath:f32,
    breath:vec4f,
    flame:vec4f,
    cinders:vec4f,
    mantle:vec4f,
    drape:vec4f,
    windTravel:f32, snow:f32, winterStorm:f32, oathFlame:f32,
    frost:vec4f, osric:vec4f, shroud:vec4f, gaze:vec4f
}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var linearRepeat:sampler;
@group(0) @binding(2) var linearEdge:sampler;
@group(0) @binding(3) var noises:texture_2d<f32>;
fn square(x:f32)->f32{return x*x;}
fn fifth(x:f32)->f32{return square(square(x))*x;}
fn hash(p:vec2f)->f32 {
    return fract(52.982*fract(dot(p,vec2f(.06711056,.00583715))));
}
fn luma(c:vec3f)->f32 {return dot(c,vec3f(.2126,.7152,.0722));}
fn encode(v:vec3f)->vec2f {
    let q=v.xy/dot(abs(v),vec3f(1.));
    return .5+.5*select(q,(1.-abs(q.yx))*select(vec2f(-1),vec2f(1),q>=vec2f(0)),v.z<0.);
}
fn decode(p:vec2f)->vec3f {
    let xy=p*2.-1.;
    let v=vec3f(xy,1.-abs(xy.x)-abs(xy.y));
    let q=saturate(-v.z);
    return normalize(vec3f(xy+select(vec2f(q),vec2f(-q),xy>=vec2f(0.)),v.z));
}
fn unproject(uv:vec2f,z:f32)->vec3f {
    let p=f.inv*vec4f(uv*vec2f(2,-2)+vec2f(-1,1),z,1.);
    return p.xyz/p.w;
}
fn project(p:vec4f)->vec2f { return p.xy*vec2f(.5,-.5)/p.w+.5; }
fn cloudShade(p:vec3f)->f32 {
    let q=p.xz-f.sun.xz*p.y/max(.08,f.sun.y);
    let n=textureSampleLevel(noises,linearRepeat,q*.00127+vec2f(-f.time*.0009,.13),0.).r;
    return .42+.58*smoothstep(.26,.59,n);
}
struct Screen { @builtin(position) p:vec4f, @location(0) uv:vec2f }
@vertex fn screen(@builtin(vertex_index) id:u32)->Screen{
    let t=vec2f(f32((id<<1u)&2u),f32(id&2u));
    return Screen(vec4f(t*vec2f(2,-2)+vec2f(-1,1),0.,1.),t);
}

@group(0) @binding(4) var roofs:texture_2d<u32>;
@group(0) @binding(5) var skyProbes:texture_3d<f32>;
fn roofHeight(xz:vec2f)->f32{
    let i=clamp(vec2i(floor(xz*4.))+2048,vec2i(0),vec2i(4095));
    return f32(textureLoad(roofs,i,0).x)*.015625-64.;
}
fn uncovered(p:vec3f)->f32{
    return 1.-smoothstep(.091,.462,roofHeight(p.xz)-p.y);
}
fn rainExposure(p:vec3f)->f32{
    // Soften the drip line and retain a trace of water carried in by feet.
    let a=vec3f(.336,0.,.254);
    let b=vec3f(-a.z,0.,a.x);
    return .083+.425*uncovered(p)+.123*(uncovered(p+a)+uncovered(p-a)+uncovered(p+b)+uncovered(p-b));
}
// Each texel represents a 75 cm cell over the city. The two middle
// coefficients are the horizontal first moments of the visible hemisphere.
fn irradiance(p:vec3f,n:vec3f)->vec2f{
    let q=(p.xzy+n.xzy*.567-vec3f(-96.,-117.,2.))/vec3f(192.,168.,48.);
    let rim=min(min(q,1.-q),vec3f(1.));
    let weight=smoothstep(.001,.038,min(rim.x,min(rim.y,rim.z)));
    if(weight<=0.){return vec2f(1.,0.);}
    let probe=textureSampleLevel(skyProbes,linearEdge,q,0.);
    let bent=(probe.gb-.50196)/1.75;
    let directional=dot(n.xz,bent);
    let open=clamp(.056+.944*probe.r+directional*.945,.043,1.);
    let bounce=probe.a*(.163+.829*sqrt(probe.r));
    return mix(vec2f(1.,0.),vec2f(open,bounce),weight);
}
fn ambientLight(p:vec3f,n:vec3f)->vec3f{
    let skyN=saturate(n.y*.55+.52);
    let hemi=mix(vec3f(.194,.146,.106)*f.day+.013,f.sky,skyN);
    let light=irradiance(p,n);
    let sky=(hemi*(.91+.21*saturate(dot(n,-f.sun)))+f.flash*.266)*light.x;
    let bounced=vec3f(.114,.089,.062)*light.y*f.day*(1.-.47*f.storm);
    return sky+bounced;
}

// Tangent basis with no polar singularity. The two hemispheres use the
// same construction in the material and deferred illumination passes.
fn fibreBasis(n:vec3f)->vec3f {
    let s=select(-1.,1.,n.z>=0.);
    let a=-1./(s+n.z);
    return vec3f(1.+s*n.x*n.x*a,s*n.x*n.y*a,-s*n.x);
}

fn windowId(site:vec2f,dye:vec3f)->vec3f {
    return vec3f(fract(dye.rg+vec2f(hash(site),hash(site.yx*7.397))),dye.b);
}
fn windowFlame(id:vec3f,daylight:f32)->f32{
    let tavern=id.b>.956;
    let on=.264+.543*id.r;
    let busy=id.g>.336||tavern;
    let lamplight=select(0.,1.-smoothstep(on-.088,on,daylight),busy);
    let stays=select(.0,.23+.21*id.b,tavern||id.r>.95);
    let pulse=1.+.023*sin(f.time*6.07+id.g*72.)+.028*cos(f.time*9.648+id.g*37.);
    return max(lamplight,stays)*pulse*(.231+.824*id.r+.352*id.b);
}
