@group(1) @binding(0) var<storage,read> transforms:array<mat4x4f>;
@group(1) @binding(1) var stones:texture_2d_array<f32>;
@group(1) @binding(2) var relief:texture_2d_array<f32>;
@group(1) @binding(3) var decals:texture_2d_array<f32>;
@group(1) @binding(4) var ground:texture_2d<f32>;
@group(1) @binding(5) var hills:texture_2d<u32>;
@group(1) @binding(6) var alps:texture_2d<u32>;
@group(1) @binding(7) var filtered:sampler;
@group(1) @binding(8) var<storage,read> prior:array<mat4x4f>;
@group(1) @binding(9) var skyAccess:texture_2d<f32>;
@group(1) @binding(10) var glacier:texture_2d<f32>;
struct Vertex {
 @location(0) pos:vec3f,
 @location(1) normal:vec4f,
 @location(2) uv:vec2f,
 @location(3) color:vec4f,
 @location(4) detail:vec4u,
 @builtin(instance_index) instance:u32
}
struct Vary {
 @builtin(position) clip:vec4f,
 @location(0) world:vec3f,
 @location(1) normal:vec3f,
 @location(2) uv:vec2f,
 @location(3) color:vec4f,
 @location(4) @interpolate(flat) material:u32,
 @location(5) prevClip:vec4f,
 @location(6) @interpolate(flat) fade:f32
}
override CASCADE:i32=-1;
fn high(p:vec2i)->f32{
    return f32(textureLoad(alps,clamp(p,vec2i(0),vec2i(1024)),0).r)/16.-64.;
}
fn low(p:vec2i)->f32{
    return f32(textureLoad(hills,clamp(p,vec2i(0),vec2i(1536)),0).r)/64.-64.;
}
fn bladeRoot(world:vec2f)->f32{
    let q=world/.75+768.;
    let g=vec2i(floor(q));
    let d=fract(q);
    let x=low(g+vec2i(1,0));
    let z=low(g+vec2i(0,1));
    if(d.x+d.y<=1.){
        return low(g)*(1.-d.x-d.y)+x*d.x+z*d.y;
    }
    return low(g+vec2i(1))*(d.x+d.y-1.)+x*(1.-d.y)+z*(1.-d.x);
}
// Trace beyond the shadow cascades in the solar azimuth. Lateral spacing
// increases as far occluders subtend smaller angles.
fn alpineSun(g:vec2i,y:f32)->f32{
    let dir=f.sun/max(.031,length(f.sun.xz));
    var tangent=-4.;
    var span=1.98;
    for(var i=0;i<17;i++){
        let point=g+vec2i(round(dir.xz*span));
        let rise=(high(point)-y-6.)/(span*9.);
        tangent=max(tangent,rise);
        span=span*1.269+1.16;
    }
    return smoothstep(tangent-.107,tangent+.078,dir.y);
}
fn landscape(world:vec3f,v:Vertex,scale:f32)->Vary {
    var q=world;
    var n=vec3f(0.,1.,0.);
    let outland=v.detail.x==23u;
    var tint=v.color;
    let di=vec2i(1,0);
    let dj=vec2i(0,1);
    if(outland) {
        let g=vec2i(round(q.xz/9.))+512;
        let y=high(g);
        q=vec3f(f32(g.x-512)*9.,y+v.pos.y*84.,f32(g.y-512)*9.);
        if(CASCADE== -1){tint.x=alpineSun(g,y);}else{tint.x=.864;}
        n=normalize(vec3f(high(g-di)-high(g+di),18.,high(g-dj)-high(g+dj)));
    }else{
        let g=vec2i(round(q.xz/.75))+768;
        q.y=low(g)+v.pos.y*(.09*scale+1.);
        n=normalize(vec3f(low(g-di)-low(g+di),1.5,low(g-dj)-low(g+dj)));
    }
    return Vary(vec4f(0.),q,n,q.xz,tint,v.detail.x,vec4f(0.),0.);
}
fn gust(q:vec3f,w:f32,mat:u32,uv:vec2f,time:f32)->vec3f{
    if(w==0.){return q;}
    if(w<0.){return q+vec3f(sin(time*3.+q.y*9.)*.032,cos(q.y*11.+time*3.2)*.014,.018*sin(time*4.6+q.x*10.))*w*f.gust;}
    let v=dot(q.xz,vec2f(.67,.42));
    let t=time*(1.3+f.gust);
    let turbulence=sin(v*.48+t)*.7+sin(v*1.25+t*1.9)*.35;
    let sway=f.gust*w*(.35+turbulence);
    if(mat==97u){
        let rustle=sin(q.y*4.35-t*3.74+v*2.71)*.518+turbulence*.392;
        return q+f.gust*w*vec3f(.135*rustle,.068*rustle,.153*rustle);
    }
    if(mat>=138u&&mat<=140u){
        let draft=sin(t*4.14+q.x*1.817+q.z*2.16)*.365+.338*turbulence;
        return q+w*f.gust*vec3f(.32+draft*.47,.023+draft*.11,.23+draft*.66);
    }
    if(mat==170u){
        let fold=.483*sin(q.y*1.72-t*3.31+q.x*1.35)+.126*sin(q.y*5.416+t*4.36+uv.x*7.6);
        return q+w*f.gust*vec3f(.24+turbulence*.27+fold*.48,.142+.227*fold,.117+fold*.654);
    }
    if(mat==44u||mat==45u||mat==48u){
        let wave=sin(q.y*2.7-t*3.1+q.x*1.7)*.19+sin(q.y*4.4+t*4.6+uv.x*4.)*.061;
        return q+f.gust*w*vec3f(.32+wave,.17+wave*.4,wave*.9+turbulence*.31);
    }
    if(mat==112u||mat==34u||mat==35u||mat==36u||mat==40u||mat==41u||mat==42u){
        return q+vec3f(sway*.13,-abs(sway)*.025,sway*.052);
    }
    return q+vec3f(.25*sway,sin(t*2.7+v*2.3)*w*.056,.105*sway);
}
// Linear weights in the actual UV grid keep the hem and the four edges
// exact. Use the same deformation for depth, colour and reflection passes.
fn drapeSkin(uv:vec2f,grid:vec4f,old:bool)->mat4x4f{
    let size=vec2u(grid.zw);
    let g=clamp(uv,vec2f(0.),vec2f(1.))*(grid.zw-1.);
    let lo=min(vec2u(g),size-2u);
    let s=g-vec2f(lo);
    let id=u32(grid.y)+lo.x+lo.y*size.x;
    let next=id+size.x;
    let w=vec4f((1.-s.x)*(1.-s.y),s.x*(1.-s.y),(1.-s.x)*s.y,s.x*s.y);
    if(old){
        return prior[id]*w.x+prior[id+1u]*w.y+prior[next]*w.z+prior[next+1u]*w.w;
    }
    return transforms[id]*w.x+transforms[id+1u]*w.y+transforms[next]*w.z+transforms[next+1u]*w.w;
}
fn place(v:Vertex)->Vary{
    let m=transforms[v.instance];
    var p=v.pos;
    var n=v.normal.xyz;
    var prev=vec4f(0.);
    let cloak=v.detail.x==44u&&m[3].w>.5&&floor(m[3].w)==f.drape.x;
    let shroud=v.detail.x==170u&&m[3].w>.5&&floor(m[3].w)==f.shroud.x;
    if(cloak||shroud){
        let grid=select(f.drape,f.shroud,shroud);
        let a=drapeSkin(v.uv,grid,false);
        if(CASCADE== -1){
            let b=drapeSkin(v.uv,grid,true);
            prev=f.prev*(prior[8192u+u32(m[3].w)]*(b*vec4f(p,1.)));
        }
        p=(a*vec4f(p,1.)).xyz;
        n=(a*vec4f(n,0.)).xyz;
    }else if(m[3].w>0.5) {
        let bone=u32(m[3].w);
        var a=transforms[bone+v.detail.y];
        if(v.detail.w!=0u){
            let t=f32(v.detail.w)/255.;
            a=a*(1.-t)+transforms[bone+v.detail.z]*t;
        }
        if(CASCADE== -1){
            var b=prior[bone+v.detail.y];
            if(v.detail.w!=0u){
                let t=f32(v.detail.w)/255.;
                b=b*(1.-t)+prior[bone+v.detail.z]*t;
            }
            prev=f.prev*(prior[8192u+bone]*(b*vec4f(p,1.)));
        }
        p=(a*vec4f(p,1.)).xyz;
        n=(a*vec4f(n,0.)).xyz;
    }
    let basis=mat3x3f(m[0].xyz,m[1].xyz,m[2].xyz);
    var q=basis*p+m[3].xyz;
    var mat=v.detail.x;
    if(mat==22u||mat==23u){return landscape(q,v,m[0].x);}
    if(mat==126u){
        let onEdge=smoothstep(.273,.691,length(v.pos.xz))*(1.-smoothstep(.38,1.21,v.pos.y));
        if(onEdge>.0){
            let soil=bladeRoot(q.xz);
            q.y=mix(q.y,soil+(v.pos.y-.249)*m[1].y,onEdge);
        }
    }
    if(mat==127u||mat==128u){
        let anchor=select(q.xz,m[0].xz*v.uv.x+m[2].xz*v.uv.y+m[3].xz,mat==127u);
        q.y=bladeRoot(anchor)+m[1].y*v.pos.y;
    }
    if(mat==43u||mat==66u||mat==72u){
        q.y=bladeRoot(q.xz)+max(.0027,v.pos.y*m[1].y);
    }
    if(mat==34u||mat==112u){
        // Bend the meadow onto the same triangular cells as the rendered
        // ground. Each individual blade uses its own anchor throughout a gust.
        let xz=select(q.xz,m[0].xz*v.uv.x+m[2].xz*v.uv.y+m[3].xz,mat==112u);
        let close=smoothstep(.297,1.137,distance(xz,f.eye.xz));
        var height=close;
        if(f.flame.w>.01){
            let pos=xz-f.cinders.xy;
            let run=dot(pos,f.cinders.zw);
            let across=abs(dot(pos,vec2f(f.cinders.w,-f.cinders.z)));
            let burn=(1.-smoothstep(.17,.66+.195*run,across))*smoothstep(.913,3.227,run)*(1.-smoothstep(12.456,15.,run));
            height*=1.-.937*f.flame.w*burn;
        }
        q.y=bladeRoot(xz)+m[1].y*v.pos.y*height;
    }
    let sq=vec3f(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    n=normalize(basis*(n/max(sq,vec3f(.00001))));
    let tint=select(vec3f(m[0].w,m[1].w,m[2].w),vec3f(.914),mat==8u||mat==126u);
    var color=v.color*vec4f(tint,1.);
    if(f.mantle.w>.5&&floor(m[3].w)==floor(f.mantle.w)){
        // Re-dye the horsehair plume and the gathered collar. The thread
        // on the banner itself is separated from the dyed wool per pixel.
        let court=fract(f.mantle.w)>.1;
        if(mat==44u){mat=select(152u,166u,court);}
        if(court){
            if(mat==9u&&color.r<.801){mat=167u;}
            if(mat==51u){color=vec4f(vec3f(1.,.924,.784)*(.619+.939*color.r),color.a);}
            if(mat==50u||mat==27u){color=vec4f(vec3f(1.349,1.281,1.19)*color.r,color.a);}
            if(mat==18u){color=vec4f(vec3f(1.,.824,.448),color.a);}
        }
        if((mat==11u||mat==50u||mat==27u)&&color.r>2.31*color.g&&color.r>.389){
            color=vec4f(f.mantle.rgb*color.r,color.a);
        }
    }
    if(mat==119u){
        // Each instance has the same occupants through detail transitions.
        let id=m[3].xz;
        color=vec4f(windowId(id,v.color.rgb),v.color.a);
    }
    if(CASCADE== -1&&m[3].w<.5&&v.normal.w!=0.){
        prev=f.prev*vec4f(gust(q,v.normal.w,mat,v.uv,f.lastTime),1.);
    }
    if(!cloak){q=gust(q,v.normal.w,mat,v.uv,f.time);}
    let fade=select(fract(m[3].w),m[3].w,m[3].w<0.);
    let mask=select(fade,fade-1.,fade>.5);
    // Mark a dissolving Osric separately from normal near-camera fades.
    let frost=mask>.001&&f.osric.w!=0.&&m[3].w>.5&&floor(m[3].w)==f.shroud.x;
    return Vary(vec4f(0.),q,n,v.uv,color,mat,prev,mask*2.+select(0.,3.,frost));
}
@vertex fn scene(v:Vertex)->Vary {
    var o=place(v);
    if(CASCADE== -4){o.clip=f.probeVP*vec4f(o.world,1.);}
    else if(CASCADE== -3){o.clip=f.squareVP*vec4f(o.world,1.);}
    else if(CASCADE== -2){o.clip=f.mirror*vec4f(o.world,1.);}
    else if(CASCADE<0){o.clip=f.vp*vec4f(o.world,1.);}
    else{o.clip=f.shadow[max(0,CASCADE)]*vec4f(o.world,1.);}
    return o;
}
@fragment fn alphaDepth(v:Vary) {
    if(v.material==135u||v.material==136u){
        if(textureSample(decals,linearRepeat,v.uv,i32(v.material)-100).a<.344){discard;}
        return;
    }
    if(v.material>=141u&&v.material<=143u){
        if(textureSample(decals,linearRepeat,v.uv,i32(v.material)-92).a<.293){discard;}
    }
    if(v.material==170u&&textureSample(decals,linearRepeat,v.uv,63).a<.37){discard;}
    if(v.material==152u&&textureSample(decals,linearRepeat,v.uv,12).a<.405){discard;}
    if(v.material>=112u){return;}
    let leaf=v.material<=43u||(v.material>=60u&&v.material<=66u)||v.material==70u||v.material==71u||v.material==97u;
    if(v.material>=32u && textureSample(decals,linearRepeat,v.uv,i32(v.material)-32).a<select(.39,.339,leaf)){discard;}
}
