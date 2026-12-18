fn sunCoord(p:vec3f,id:i32)->vec3f{
    let c=f.shadow[id]*vec4f(p,1.);
    return vec3f(c.xy*vec2f(.5,-.5)+.5,c.z);
}
fn inside(q:vec2f,pad:f32)->bool{return max(abs(q.x-.5),abs(q.y-.5))<.5-pad;}
fn shadowTest(q:vec3f,id:i32)->f32 {
    return textureSampleCompareLevel(sunmap,comparison,q.xy,id,q.z);
}
fn sunVisibility(p:vec3f,n:vec3f,d:f32)->f32 {
    if(d>580.||f.day<.04){return 1.;}
    var id=0;
    if(d>17.){id=1;}
    if(d>90.){id=2;}
    let width=array<f32,3>(43.,202.,790.);
    let texel=1./f32(textureDimensions(sunmap).x);
    let bias=width[id]*texel;
    let slope=sqrt(1.-saturate(square(dot(n,f.sun))));
    var q=sunCoord(p+n*bias*(.42+slope*1.47)+f.sun*bias*.55,id);
    if(!inside(q.xy,.001)){
        if(id==2){return 1.;}
        id+=1;
        q=sunCoord(p+(n*1.72+f.sun)*width[id]*texel,id);
        if(!inside(q.xy,.001)){return 1.;}
    }
    if(id==2){return shadowTest(q,id);}
    let a=texel*(.74+.25*slope);
    var value=shadowTest(q,id)*2.;
    value+=shadowTest(q+vec3f(-a,-a*.5,0.),id);
    value+=shadowTest(q+vec3f(a*.5,-a,0.),id);
    value+=shadowTest(q+vec3f(a,a*.5,0.),id);
    value+=shadowTest(q+vec3f(-a*.5,a,0.),id);
    return value/6.;
}

// The blocker distance is stored in a radial map in units of each lamp's
// range. Blend comparisons rather than depth so gaps stay open at edges.
@group(0) @binding(6) var lampDepth:texture_2d_array<f32>;
fn lampVisibility(id:f32,ray:vec3f,d2:f32,r2:f32,normal:vec3f)->f32 {
    if(id<.5||d2<.037||f.quality<.78){return 1.;}
    let d=sqrt(d2);
    let uv=encode(ray);
    let layer=i32(id)-1;
    let span=sqrt(r2);
    let facing=saturate(dot(-ray,normal)/d);
    let compareDepth=d-(.013+d*(.008+.032*(1.-facing)));
    let depths=textureGather(0,lampDepth,linearEdge,uv,layer)*span;
    let edge=vec4f(.016+d*.0128);
    let center=vec4f(compareDepth);
    let compare=smoothstep(center-edge,center+edge,depths);
    let weights=fract(uv*vec2f(textureDimensions(lampDepth))-.5);
    let coverage=mix(mix(compare.w,compare.z,weights.x),mix(compare.x,compare.y,weights.x),weights.y);
    // Some illumination returns from surrounding masonry and timber.
    return .116+.884*coverage;
}

// Estimate the penumbra from the mean receiver-to-blocker separation in
// the orthographic sun frustum. A low-discrepancy disk rotates per frame
// so the temporal resolve can integrate it at full output resolution.
fn penumbra(p:vec3f,n:vec3f,id:i32,rand:f32)->f32 {
    let res=f32(textureDimensions(sunmap).x);
    let size=select(43.,202.,id==1)/res;
    let NoL=abs(dot(f.sun,n));
    let slope=sqrt(1.-saturate(NoL*NoL));
    let q=sunCoord(p+size*(n*(.48+slope*1.21)+f.sun*.453),id);
    if(!inside(q.xy,.004)){return -1.;}
    let centre=q.xy*res;
    let angle=rand*TAU;
    var spin=vec2f(cos(angle),sin(angle));
    let orbit=mat2x2f(-.737369,.67549,-.67549,-.737369);
    var sum=0.;
    var blockers=0.;
    let search=select(4.074,2.28,id==1);
    for(var i=0;i<5;i++){
        let pixel=centre+spin*(search*sqrt(f32(i)*.25));
        let depth=textureLoad(sunmap,vec2i(pixel),id,0);
        let height=(q.z-depth)*1999.;
        if(height>size*(.753+1.46*slope)){
            sum+=min(height,51.);
            blockers+=1.;
        }
        spin=orbit*spin;
    }
    let gap=sum/max(1.,blockers);
    let radius=clamp(.712+.00473*gap/size,.723,6.43);
    // Bias only the wider samples, where a grazing receiver would otherwise
    // occlude itself. Light-space Z spans 1..2000 metres.
    var out=0.;
    let count=select(6,10,blockers>0.&&radius>1.086);
    for(var i=0;i<count;i++){
        let r=radius*sqrt((f32(i)+rand)/f32(count));
        let bias=max(.0,r-.8)*size*min(2.22,slope/(NoL+.023))/1999.;
        let test=vec3f(q.xy+spin*r/res,q.z-bias);
        out+=shadowTest(test,id);
        spin=orbit*spin;
    }
    return out/f32(count);
}
fn softSun(p:vec3f,n:vec3f,d:f32,pixel:vec2f)->f32 {
    if(d>85.||f.quality<.891||f.day<.105){return sunVisibility(p,n,d);}
    let rng=hash(pixel+fract(f.tick*.618034)*8.261);
    let near=penumbra(p,n,select(0,1,d>17.),rng);
    if(near<0.){return sunVisibility(p,n,d);}
    if(d>14.&&d<=17.){
        return mix(near,sunVisibility(p,n,18.),smoothstep(14.,17.,d));
    }
    return near;
}
