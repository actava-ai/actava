// Depth-guided upsampling protects the edge of the knight and moving sword
// where one low-resolution cell can cover both foreground and background.
@group(1) @binding(0) var gas:texture_2d<f32>;
@group(1) @binding(1) var opaque:texture_depth_2d;
@fragment fn bringForward(s:Screen)->@location(0) vec4f {
    let half=s.p.xy*.5-.5;
    let lo=vec2i(floor(half));
    let hi=vec2i(f.size*.5)-1;
    let d=fract(half);
    let z=textureLoad(opaque,vec2i(s.p.xy),0);
    var result=vec4f(0.);
    var weight=0.;
    let offset=vec2i(i32(f.tick)%2,(i32(f.tick)/2)%2);
    for(var j=0;j<4;j++){
        let delta=vec2i(j%2,j/2);
        let at=clamp(lo+delta,vec2i(0),hi);
        let other=textureLoad(opaque,2*at+offset,0);
        let error=abs(other-z)/max(.00016,z);
        let w=1.-abs(d-vec2f(delta));
        let k=w.x*w.y/(1.+square(error*16.));
        result+=k*textureLoad(gas,at,0);
        weight+=k;
    }
    return result/max(weight,.008);
}
