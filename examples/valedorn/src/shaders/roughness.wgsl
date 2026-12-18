@group(1) @binding(0) var image:texture_2d<f32>;
override BASE:bool=false;
fn covered(i:vec2i)->vec4f{
    let v=textureLoad(image,i,0);
    return vec4f(v.rgb,select(0.,1.,v.a>0.));
}
@fragment fn roughen(s:Screen)->@location(0) vec4f {
    if(BASE){
        let p=vec2i(s.p.xy)*2;
        return .25*(covered(p)+covered(p+vec2i(1,0))+covered(p+vec2i(0,1))+covered(p+vec2i(1,1)));
    }
    return textureSampleLevel(image,linearEdge,s.uv,0.);
}
