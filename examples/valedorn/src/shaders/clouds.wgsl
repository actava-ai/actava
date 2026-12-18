// One unit in cloud space is a kilometre. Cache optical coefficients, not RGB,
// to keep the whole dome responsive to the sun while refreshing a few rows.
@group(1) @binding(0) var cloudField:texture_3d<f32>;
fn cap(h:f32)->f32 {
    return smoothstep(-.024,.118,h)*(1.-smoothstep(.29,1.05,h));
}
fn airMass(p:vec3f)->vec4f{
    let shift=vec3f(.038*p.y*p.y,0.,.013*p.y);
    return textureSampleLevel(cloudField,linearRepeat,p*vec3f(.102,.119,.103)+shift,0.);
}
fn cover(v:vec4f,h:f32)->f32 {
    let mass=dot(v,vec4f(.691,.144,.135,.074));
    return mass-.527+.261*f.storm-(1.-cap(h))*.218;
}
fn density(p:vec3f)->f32{
    let v=airMass(p);
    let shape=cover(v,p.y);
    if(shape< -.132){return 0.;}
    let q=textureSampleLevel(cloudField,linearRepeat,p*vec3f(.438,.393,.467)+v.y*.023,0.);
    let fractal=dot(q-.49,vec4f(.164,.112,.192,.128));
    let erosion=dot(v.ba,vec2f(.094,.082))-.107;
    let curls=textureSampleLevel(cloudField,linearRepeat,p*vec3f(1.047,1.424,1.058)+q.yzx*.112,0.);
    let turbulent=dot(curls.yzw-.49,vec3f(.082,.071,.062));
    let k=shape+fractal*.866+erosion+turbulent;
    return saturate(k*6.24)*cap(p.y);
}
fn shade(p:vec3f)->f32 {
    return cap(p.y)*saturate(cover(airMass(p),p.y)*5.72);
}
@fragment fn dome(s:Screen)->@location(0) vec4f {
    let theta=(s.uv.x-.5)*TAU;
    let elev=s.uv.y*(PI*.5);
    let ray=vec3f(cos(elev)*sin(theta),sin(elev),-cos(elev)*cos(theta));
    if(ray.y<.018){return vec4f(0.,0.,0.,1.);}
    let wind=vec3f(-.011,0.,.0031)*f.time;
    var p=vec3f(3.239,0.,.948)+wind+vec3f(f.eye.x,0.,f.eye.z)*.000236;
    p+=ray*(1.518/max(ray.y,.033));
    p.y=.0;
    // More samples are needed for low slant angles. A common sequence of
    // height planes keeps thin wisps coherent across adjacent view rays.
    let steps=select(34,48,ray.y<.346);
    let stride=1./(f32(steps)*max(ray.y,.115));
    let t=ray*stride;
    p+=t*.5;
    var trans=1.;
    var luminous=0.;
    var bounce=0.;
    let sun=f.sun;
    for(var i=0;i<steps;i++){
        let den=density(p);
        if(den>.003){
            let tau=den*stride*8.71;
            let a=1.-exp(-tau);
            let oc=shade(p+sun*.082)*.149+shade(p+sun*.229)*.204+
                   shade(p+sun*.406)*.309+shade(p+sun*.762)*.43+shade(p+sun*1.17)*.539;
            let beam=exp(-oc*7.18)+.31*exp(-oc*2.418);
            let powder=1.-exp(-den*4.48);
            luminous+=a*trans*beam*(.792+.424*powder);
            bounce+=a*trans*(.41+.94*p.y+.16*powder);
            trans*=1.-a;
            if(trans<.007){break;}
        }
        p+=t;
    }
    // A separate thin ice layer streaks across the gaps above the cumulus.
    let uv=ray.xz/max(ray.y,.045)*vec2f(.125,.173)+wind.xz*.149;
    let w=textureSampleLevel(noises,linearRepeat,uv,0.);
    let stratus=textureSampleLevel(noises,linearRepeat,uv*vec2f(.483,2.091)+w.xy*.054,0.);
    let ice=smoothstep(.527,.749,w.x*.35+stratus.x*.289+stratus.y*.22+stratus.z*.164)*.224;
    return vec4f(luminous,bounce,ice,trans);
}
