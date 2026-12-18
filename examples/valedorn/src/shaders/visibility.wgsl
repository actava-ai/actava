@group(1) @binding(0) var depthTex:texture_depth_2d;
@group(1) @binding(1) var formTex:texture_2d<f32>;
@group(1) @binding(2) var dyeTex:texture_2d<f32>;
@group(1) @binding(3) var sunmap:texture_depth_2d_array;
@group(1) @binding(4) var comparison:sampler_comparison;
@group(1) @binding(5) var skyTex:texture_2d<f32>;
@group(1) @binding(6) var<storage,read> lanterns:array<vec4f>;
@group(1) @binding(9) var<storage,read> feet:array<vec4f>;
fn depth(uv:vec2f)->f32{return textureLoad(depthTex,vec2i(clamp(uv*f.size,vec2f(0.),f.size-1.)),0);}
@fragment fn occlusion(s:Screen)->@location(0) vec4f{
    let z=depth(s.uv);
    let p=unproject(s.uv,z);
    let d=length(p-f.eye);
    let rnd=hash(s.p.xy+fract(f.tick*.618)*8.14);
    var oc=0.;
    var contact=1.;
    let h=textureLoad(formTex,vec2i(s.uv*f.size),0);
    let n=decode(h.xy);
    if(z>0.&&d<121.){
        var rot=vec2f(cos(rnd*TAU),sin(rnd*TAU));
        let radius=min(104.,f.size.y*min(2.35,.53+d*.085)/d);
        let radiusW=radius*d*f.pixel.y;
        let dist2=square(radiusW);
        for(var i=0;i<11;i++){
            rot=mat2x2f(-.73737,.67549,-.67549,-.73737)*rot;
            let r=(f32(i)+.62+.36*rnd)/11.;
            let uv=s.uv+rot*f.pixel*(1.5+radius*r*r);
            let b=unproject(uv,depth(uv))-p;
            let l2=dot(b,b);
            let fac=saturate(1.-l2/dist2);
            let horizon=max(0.,(dot(b,n)-radiusW*.005)*inverseSqrt(l2+.000003)-.086);
            oc+=horizon*fac;
        }
        oc=clamp(oc*.218,0.,.72)*(1.-smoothstep(73.,121.,d));
        if(d<26.&&dot(n,f.sun)>.0){
            let sunEnd=f.vp*vec4f(p+f.sun*.52,1.);
            let delta=project(sunEnd)-s.uv;
            for(var i=0;i<6;i++){
                let k=(f32(i)+.65+rnd)/6.;
                let u=s.uv+delta*k;
                let blocker=depth(u);
                let expected=mix(z,sunEnd.z/sunEnd.w,k);
                let gap=(blocker-expected)*d/max(z,.0001);
                if(gap>.016&&gap<.16&&inside(u,.002)){contact=.31;break;}
            }
        }
    }
    // Bind soft contact to the animated feet rather than to the body centre.
    if(n.y>.23&&d<23.&&f.contacts>0.){
        var light=1.;
        let marks=vec4u(feet[bootTile(p)]);
        for(var group=0u;group<4u;group++){
            var bits=marks[group];
            while(bits!=0u){
                let i=firstTrailingBit(bits)+21u*group;
                bits&=bits-1u;
                let at=feet[i*2u];
                let delta=p-at.xyz;
                if(abs(delta.y)>.372||dot(delta,delta)>3.){continue;}
                let q=feet[i*2u+1u];
                let uv=vec2f(delta.x*q.w-delta.z*q.z,delta.x*q.z+delta.z*q.w)*q.xy;
                light*=1.-at.w*exp(-dot(uv,uv)-abs(delta.y)*6.233);
            }
        }
        oc=1.-(1.-oc)*light;
    }
    // Integrate a height-dependent layer of valley mist. Store the mean and
    // the directly illuminated part separately. Reconstruct distance in the
    // full-resolution pass so sunlight never bleeds over a near silhouette.
    let ray=(p-f.eye)/d;
    let stop=min(d,168.);
    let steps=select(7,13,f.quality>.8);
    let stride=stop/f32(steps);
    let breeze=vec2f(-f.time*.000827,f.time*.00042);
    let overcast=smoothstep(.147,.627,f.storm);
    let veil=.139+.484*overcast+.107*f.rain;
    var volume=vec2f(0.);
    for(var j=0;j<steps;j++){
        let walked=stride*(f32(j)+rnd);
        let pos=f.eye+ray*walked;
        let uv=pos.xz*.00571+vec2f(.0047,.007)*pos.y;
        let large=textureSampleLevel(noises,linearRepeat,uv+breeze,0.).xy;
        let small=textureSampleLevel(noises,linearRepeat,uv*2.73+breeze*1.71+large*.12,0.).yx;
        let eddies=smoothstep(.341,.718,.526*large.x+.252*large.y+.14*small.x+.082*small.y);
        let height=max(.0,pos.y-4.6-eddies*6.11);
        let fog=exp(-height*.042)*(.671+.213*large.y+eddies*.27);
        let low=exp(-height*.231)*eddies*1.15;
        let a=veil*(fog+low)+.019+.041*f.rain;
        let idx=select(1,2,walked>79.);
        let q=sunCoord(pos,idx);
        let lit=shadowTest(q,idx);
        volume+=a*vec2f(lit,1.);
    }
    return vec4f(1.-oc,contact,volume*(.699/f32(steps)));
}

// Closest approach of the finite receiver-light segment and each body.
// The emitter subtends a larger angle near the blocker, widening the
// projected edge with separation. Suppress self-shadow within the proxy.
fn movingShadow(p:vec3f,l:vec3f,ll:f32,index:i32)->f32{
    let list=vec2i(lanterns[48+index].xy);
    var strength=1.;
    for(var k=0;k<list.y;k++){
        let j=list.x+2*k;
        let a=lanterns[j];
        let b=lanterns[j+1];
        let axis=b.xyz-a.xyz;
        let delta=p-a.xyz;
        let aa=dot(axis,axis);
        let al=dot(axis,l);
        let av=dot(axis,delta);
        let lv=dot(l,delta);
        let u=saturate((ll*av-al*lv)/max(.00001,ll*aa-al*al));
        let t=saturate((al*u-lv)/ll);
        let v=delta+t*l-axis*u;
        let spread=min(.317,a.w*.181+.124*t/max(.17,1.-t));
        let weight=1.-smoothstep(max(.0,a.w-spread),a.w+spread,length(v));
        let projection=smoothstep(.21*a.w,1.72*a.w,t*sqrt(ll))*(1.-smoothstep(.892,1.,t));
        strength=min(strength,1.-weight*projection*b.w*.823);
    }
    return strength;
}
