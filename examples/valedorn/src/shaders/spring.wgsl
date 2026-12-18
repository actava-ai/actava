// Thirty two rings along each ballistic arc. The rings share both
// position and tangent at their seams. The jitter travels at flow speed.
struct Strand {
    @builtin(position) clip:vec4f,
    @location(0) position:vec3f,
    @location(1) normal:vec3f,
    @location(2) tangent:vec3f,
    @location(3) detail:vec3f,
}
@vertex fn strand(@builtin(vertex_index) id:u32,@builtin(instance_index) k:u32)->Strand{
    let cell=id/6u;
    let corner=array<vec2u,6>(vec2u(0,0),vec2u(0,1),vec2u(1,1),
                                vec2u(1,1),vec2u(1,0),vec2u(0,0))[id%6u];
    let j=k/8u;
    let a=TAU*(f32(k%8u)+.5*f32(j))/8.;
    let across=TAU*f32(cell%10u+corner.x)/10.;
    let ratio=f32(cell/10u+corner.y)/32.;
    let spent=ratio*jetTime[j];
    let flow=spouts[j];
    let velocity=vec2f(flow.z,flow.w-spent*9.81);
    let forward=vec3f(sin(a),0.,cos(a));
    let side=vec3f(cos(a),0.,-sin(a));
    let up=vec3f(0.,1.,0.);
    let axis=normalize(forward*velocity.x+up*velocity.y);
    let vertical=cross(axis,side);
    let offset=(spent-f.time)+f32(k)*.4617;
    let theta=offset*103.+f32(k)*.317;
    let motion=sin(theta)*.081+sin(theta*2.145)*.057;
    let radius=jetR[j]*sqrt(length(flow.zw)/length(velocity))*(1.+motion*ratio);
    let n=side*cos(across)+vertical*sin(across);
    let bend=jetR[j]*ratio*(side*sin(theta*.373)*.187+vertical*sin(theta*.563)*.151);
    let center=spring+(flow.y+flow.z*spent)*forward+(flow.x+(flow.w-4.905*spent)*spent)*up;
    let p=center+bend+radius*n;
    return Strand(f.vp*vec4f(p,1.),p,n,axis,vec3f(radius,offset,ratio));
}
@fragment fn clearStream(s:Strand)->@location(0) vec4f{
    let p=s.position;
    let axis=normalize(s.tangent);
    let view=normalize(f.eye-p);
    let body=normalize(s.normal);
    if(dot(body,view)<=0.){discard;}
    let drift=textureSample(noises,linearRepeat,vec2f(s.detail.y*1.153,body.x*.148+body.y*.181));
    let n=normalize(body+(drift.xyz-.5)*(.174+.493*s.detail.z));
    let cosine=saturate(dot(view,n));
    let d=length(p-f.eye);

    // Snell's law, once on entry and once on exit. Approximate the
    // cross-section by a circular cylinder over the ray's short chord.
    let incoming=refract(-view,n,1./1.333);
    let lateral=incoming-axis*dot(axis,incoming);
    let through=max(.021,-2.*dot(lateral,body)/max(.015,dot(lateral,lateral)));
    let path=through*s.detail.x;
    let exit=normalize(body+lateral*through);
    let bent=refract(incoming,-exit,1.333);
    let transmitted=dot(bent,bent)>.5;
    let ray=select(reflect(incoming,exit),bent,transmitted);
    let origin=p+path*incoming;
    let spec=reflect(-view,n);
    let ambient=f.sky*.25+vec3f(.047,.037,.027)*f.day;
    let sunlit=f.direct*cloudShade(p)*sunVisibility(p,vec3f(0.,1.,0.),d);
    let image=mix(ambient,skyAt(ray).rgb,smoothstep(-.133,.039,ray.y));
    var color=localImage(p,ray,.126,image);
    // Where available prefer the full resolution opaque buffer over the
    // cubemap. Oblique rays that miss it keep the parallax corrected probe.
    if(transmitted&&dot(ray,f.forward)>.066){
        let separation=length(unproject(s.clip.xy*f.pixel,textureLoad(depthTex,vec2i(s.clip.xy),0))-p);
        let hit=origin+ray*clamp(separation,.05,11.);
        let clip=f.vp*vec4f(hit,1.);
        let q=project(clip);
        if(inside(q,.001)){
            let samplePoint=unproject(q,depth(q));
            let residual=samplePoint-origin;
            let ahead=dot(ray,residual);
            let weight=(1.-smoothstep(.419,.499,max(abs(q.x-.5),abs(q.y-.5))))*
                smoothstep(.0,.09,ahead)*(1.-smoothstep(.49,2.97,length(residual-ray*ahead)));
            color=mix(color,textureSampleLevel(riverBed,linearEdge,q,0.).rgb,weight);
        }
    }
    let glint=mix(ambient,skyAt(spec).rgb,smoothstep(-.23,.119,spec.y));
    let reflected=localImage(p,spec,.133,glint);
    let R=liquidFresnel(cosine);
    let T=liquidFresnel(saturate(dot(ray,exit)));
    let factor=select(1.,R+(1.-R)*T,transmitted);
    let water=mix(color*exp(-path*vec3f(.823,.382,.269)),reflected,factor);
    let bubbles=(.016+.483*smoothstep(.53,.793,drift.r))*(.161+s.detail.z);
    let light=specular(n,f.sun,view,vec3f(.02037),.152)*sunlit;
    return vec4f(mix(water,ambient*2.3+sunlit*.225,bubbles)+min(light,vec3f(11.)),1.);
}
@fragment fn throughAir(s:Screen)->River{
    let xy=vec2i(s.p.xy);
    return River(textureLoad(riverBed,xy,0),textureLoad(depthTex,xy,0));
}
