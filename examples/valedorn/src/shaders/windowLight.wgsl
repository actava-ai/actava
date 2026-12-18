// Only the local cells around window openings have emitter lists. The
// radiating rectangle illuminates the street and the projecting timber.
@group(1) @binding(12) var<storage,read> windows:array<vec4f>;
fn spill(p:vec3f,n:vec3f)->vec3f {
    let origin=windows[0];
    let shape=windows[1];
    let coord=floor(p*origin.w)-origin.xyz;
    if(any(coord<vec3f(0.))||any(coord>=shape.xyz)){return vec3f(0.);}
    let cell=u32(coord.x+shape.x*(coord.z+shape.z*coord.y));
    let list=u32(windows[2u+cell/4u][cell%4u]);
    if(list==0u){return vec3f(0.);}
    let length=min(32u,u32(windows[list].x));
    let daylight=clamp(f.day-.181*f.storm,0.,1.);
    var received=0.;
    for(var i=1u;i<=length;i++){
        let src=u32(windows[list+i/4u][i%4u]);
        let a=windows[src];
        let d=p-a.xyz;
        let range=dot(d,d)/(shape.w*shape.w);
        if(range>1.){continue;}
        let b=windows[src+1u];
        let depth=dot(b.xy,d.xz);
        if(depth<-.432){continue;}
        let c=windows[src+2u];
        let id=windowId(c.xy,vec3f(c.zw,b.w));
        let emission=windowFlame(id,daylight);
        if(emission<.01){continue;}
        // Use a representative point on the rectangle, with a finite solid
        // angle. A small diffuse return from the pavement softens the rim.
        let local=vec2f(dot(d.xz,vec2f(b.y,-b.x)),d.y);
        let edge=local-clamp(local,-vec2f(a.w,b.z),vec2f(a.w,b.z))*.741;
        let offset=vec3f(b.y*edge.x+(depth-.236)*b.x,edge.y,-b.x*edge.x+(depth-.236)*b.y);
        let q=dot(offset,offset);
        let cosine=clamp(-dot(offset,n)*inverseSqrt(q+.06),0.,1.);
        let area=a.w*b.z*4.;
        let fraction=area/(.69*area+q);
        let toward=clamp((depth+.323)*inverseSqrt(q+.268),0.,1.);
        let transfer=(.19+.81*cosine)*(.264+.736*toward)*smoothstep(-.432,-.047,depth);
        received+=emission*transfer*fraction*square(1.-range);
    }
    return vec3f(.373,.153,.045)*received;
}
