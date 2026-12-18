@group(1) @binding(0) var inputTex:texture_2d<f32>;
@group(1) @binding(1) var secondary:texture_2d<f32>;
@group(1) @binding(2) var zBuffer:texture_depth_2d;
@group(1) @binding(3) var motion:texture_2d<f32>;
@group(1) @binding(4) var material:texture_2d<f32>;
fn source(p:vec2i)->vec3f {
    return textureLoad(inputTex,clamp(p,vec2i(0),vec2i(f.size)-1),0).rgb;
}
// Five bilinear samples approximate separable Catmull-Rom reconstruction.
// The two central coefficients are handled by the hardware interpolation.
fn historyAt(uv:vec2f)->vec4f{
    let x=uv*f.size;
    let center=floor(x-.5)+.5;
    let t=x-center;
    let w0=t*(-.5+t*(1.-.5*t));
    let w1=1.+t*t*(-2.5+1.5*t);
    let w2=t*(.5+t*(2.-1.5*t));
    let w3=t*t*(.5*t-.5);
    let mid=w1+w2;
    let a=(center-1.)*f.pixel;
    let b=(center+w2/mid)*f.pixel;
    let c=(center+2.)*f.pixel;
    let u=textureSampleLevel(secondary,linearEdge,b,0.);
    let west=textureSampleLevel(secondary,linearEdge,vec2f(a.x,b.y),0.);
    let north=textureSampleLevel(secondary,linearEdge,vec2f(b.x,a.y),0.);
    let east=textureSampleLevel(secondary,linearEdge,vec2f(c.x,b.y),0.);
    let south=textureSampleLevel(secondary,linearEdge,vec2f(b.x,c.y),0.);
    let sum=mid.x*mid.y*u+(west*w0.x+east*w3.x)*mid.y+(north*w0.y+south*w3.y)*mid.x;
    return vec4f(max(sum.rgb/(1.-(w0.x+w3.x)*(w0.y+w3.y)),vec3f(0.)),u.a);
}
// Approximate short-range diffusion in skin. Importance sample a disc in
// millimetres and give red light a longer path than blue. Rotate the taps
// between temporal samples and stop at eyelashes, lips, clothing or a depth edge.
fn dermis(p:vec2i,z:f32,center:vec3f)->vec3f{
    let form=textureLoad(material,p,0);
    if(round(form.z*255.)!=8.){return center;}
    let mm=80./z;
    let density=f.focalPixels/mm;
    if(density<.32){return center;}
    let delta=TAU*fract(f.tick*.372+hash(vec2f(p)));
    var axis=vec2f(cos(delta),sin(delta));
    let n=decode(form.xy);
    let absorb=vec3f(.622,1.183,1.951);
    var energy=vec3f(1.74);
    var sum=center*energy;
    for(var i=0;i<13;i++){
        let t=(f32(i)+.5)/13.;
        let r=.48+6.8*t*t;
        let at=p+vec2i(round(axis*r*density));
        axis=mat2x2f(-.737369,.67549,-.67549,-.737369)*axis;
        let q=textureLoad(material,at,0);
        if(round(q.z*255.)!=8.){continue;}
        let dz=80./max(.00001,textureLoad(zBuffer,at,0))-mm;
        let d=sqrt(r*r+dz*dz);
        let wrap=.393+.607*saturate(dot(n,decode(q.xy)));
        let profile=exp(-absorb*d);
        let weights=wrap*(.284+3.13*t)*(profile+.418*exp(-.414*absorb*d));
        let sampleLight=min(textureLoad(inputTex,at,0).rgb,center*3.216+.073);
        sum+=weights*sampleLight;
        energy+=weights;
    }
    return mix(center,sum/energy,vec3f(.77,.584,.393));
}
@fragment fn antialias(s:Screen)->@location(0) vec4f {
    let p=vec2i(s.p.xy);
    let z=textureLoad(zBuffer,p,0);
    let w=unproject(s.uv,z);
    let prev=f.prev*vec4f(w,1.);
    let velocity=textureLoad(motion,p,0).xy;
    let uv=project(prev)+velocity;
    var color=source(p);
    if(z>.019&&f.quality>.87){color=dermis(p,z,color);}
    if(f.accumulation>0.&&f.history>0.){
        return vec4f(mix(textureLoad(secondary,p,0).rgb,color,f.accumulation),z);
    }
    if(f.history==0.||prev.w<0.||any(uv<vec2f(0.))||any(uv>vec2f(1.))){return vec4f(color,z);}
    let old=historyAt(uv);
    let a=source(p+vec2i(-1,0));
    let b=source(p+vec2i(1,0));
    let c=source(p+vec2i(0,-1));
    let d=source(p+vec2i(0,1));
    let mid=(a+b+c+d)*.25;
    let hi=max(color,max(max(a,b),max(c,d)));
    let lo=min(color,min(min(a,b),min(c,d)));
    let speed=length(f.size*(s.uv-uv));
    let expansion=(hi-lo)*.057+.0013;
    let clipped=clamp(old.rgb,lo-expansion,hi+expansion);
    let delta=abs(old.w-prev.z/prev.w);
    let trust=1.-smoothstep(.022,.241,delta/max(.000001,z));
    let reactive=textureLoad(inputTex,p,0).a;
    let blend=mix(.305,.822,trust)*pow(saturate(reactive),3.)/(1.+min(.461,speed*.039));
    let value=mix(color,clipped,blend);
    return vec4f(value,z);
}
@fragment fn glow(s:Screen)->@location(0) vec4f {
    let c=textureSampleLevel(inputTex,linearEdge,s.uv,0.).rgb;
    let diag=f.pixel*2.;
    let other=vec2f(diag.x,-diag.y);
    let a=textureSampleLevel(inputTex,linearEdge,s.uv+diag,0.).rgb;
    let b=textureSampleLevel(inputTex,linearEdge,s.uv-diag,0.).rgb;
    let m=textureSampleLevel(inputTex,linearEdge,s.uv+other,0.).rgb;
    let n=textureSampleLevel(inputTex,linearEdge,s.uv-other,0.).rgb;
    let lum=(c*2.+a+b+m+n)/6.;
    return vec4f(min(vec3f(5.),lum)*smoothstep(.38,1.62,luma(lum)),1.);
}
override HORIZONTAL:bool=true;
@fragment fn gaussian(s:Screen)->@location(0) vec4f {
    let stepDir=select(vec2f(0.,1.),vec2f(1.,0.),HORIZONTAL)/vec2f(textureDimensions(inputTex));
    var sum=vec3f(0.);
    var w=0.;
    for(var i=-6;i<=6;i++){
        let k=f32(i);
        let weight=exp(-k*k*.067);
        sum+=textureSampleLevel(inputTex,linearEdge,s.uv+stepDir*k*1.86,0.).rgb*weight;
        w+=weight;
    }
    return vec4f(sum/w,1.);
}
fn film(color:vec3f)->vec3f{
    let x=max(vec3f(0.),color);
    let v=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
    return clamp(v,vec3f(0.),vec3f(1.));
}
fn focalBlur(uv:vec2f,center:vec3f)->vec3f{
    let depthRatio=f.focus/.08;
    let z=textureSampleLevel(inputTex,linearEdge,uv,0.).w;
    let radius=clamp((abs(1.-z*depthRatio)-.088)*.013*f.size.y,0.,16.);
    if(radius<.41){return center;}
    // Gather a depth-aware disc. Reject foreground pixels that cannot
    // contribute to this circle of confusion, keeping eyelashes in focus.
    let t=hash(uv*f.size);
    var axis=vec2f(cos(t*1.17),sin(t*1.17));
    var sum=center;
    var weight=1.;
    for(var j=0;j<28;j++){
        axis=mat2x2f(-.737369,.67549,-.67549,-.737369)*axis;
        let k=sqrt((f32(j)+.5)/28.);
        let q=textureSampleLevel(inputTex,linearEdge,uv+axis*radius*k*f.pixel,0.);
        let edge=abs(1.-q.w*depthRatio)*.013*f.size.y;
        let w=select(1.,smoothstep(.13,1.21,edge-k*radius+.62),q.w>z*1.04);
        sum+=q.rgb*w;weight+=w;
    }
    return mix(center,sum/weight,smoothstep(.41,1.64,radius));
}
@fragment fn finish(s:Screen)->@location(0) vec4f {
    let uv=s.uv;
    let a=textureSampleLevel(inputTex,linearEdge,uv,0.).rgb;
    let b=textureSampleLevel(secondary,linearEdge,uv,0.).rgb;
    let dx=vec2f(f.pixel.x,0.);
    let dy=vec2f(0.,f.pixel.y);
    let mean=.25*(textureSampleLevel(inputTex,linearEdge,uv+dx,0.).rgb+textureSampleLevel(inputTex,linearEdge,uv-dx,0.).rgb+
       textureSampleLevel(inputTex,linearEdge,uv+dy,0.).rgb+textureSampleLevel(inputTex,linearEdge,uv-dy,0.).rgb);
    let detail=(a-mean)/(.017+mean+a);
    var crisp=max(vec3f(0.),a*(1.+clamp(detail*1.463,vec3f(-.267),vec3f(.289))));
    if(f.focus>0.){crisp=focalBlur(uv,crisp);}
    let dist=length(uv-.5);
    let fade=1.-.35*smoothstep(.275,.767,dist);
    let shaded=(crisp+b*.092)*f.exposure*fade;
    let lum=luma(shaded);
    // Moderate high-chroma clipping on painted cloth and carry some of
    // the blue skylight into the toe of the film curve.
    let cool=1.-smoothstep(.006,.116,lum);
    let lift=mix(vec3f(1.034,1.016,.993),vec3f(.973,1.039,1.087),cool*.91);
    let intensity=.939-.092*smoothstep(.824,3.2,lum);
    let balanced=mix(vec3f(lum),shaded,intensity)*lift;
    let c=film(balanced*.992);
    let grain=(hash(s.p.xy+floor(f.time*22.))-.5)*.012;
    let shadow=vec3f(.014,.021,.029)*(1.-smoothstep(.0,.29,lum));
    let rgb=pow(c,vec3f(.446))*.987+shadow+grain;
    let damage=smoothstep(.16,.69,dist)*f.damage;
    return vec4f(mix(rgb,vec3f(.65,.034,.012),damage*.67),1.);
}
