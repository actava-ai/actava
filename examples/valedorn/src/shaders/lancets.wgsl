// Project the same leaded panels that appear in the actual masonry openings.
// Sun shadows from the exterior buttresses and internal ribs modulate the
// projection. Nearer people and furniture also occlude the transmitted beam.
@group(2) @binding(1) var panels:texture_2d_array<f32>;

fn insideGallery(p:vec3f)->bool{
    return all(abs(p.xz)<panes)&&p.y>=-.024&&p.y<22.94;
}
fn transmission(p:vec3f,mip:f32)->vec3f{
    let ray=f.sun;
    let plane=(panes-sign(ray.xz)*p.xz)/max(abs(ray.xz),vec2f(.00001));
    let t=min(plane.x,plane.y);
    let q=p+ray*t;
    var uv=vec2f(.5);
    var panel=56;
    if(plane.x<plane.y){
        if(q.y<lowerEdge||q.y>archCrown){return vec3f(.036);}
        let a=(q.z-bayWidth*round(q.z/bayWidth))/lightWidth;
        let b=max(0.,(q.y-archSpring)/(archCrown-archSpring));
        if(4.*a*a+b*b>1.){return vec3f(.036);}
        uv=vec2f(.5-a*sign(ray.x),(archCrown-q.y)/(archCrown-lowerEdge));
    }else{
        let plate=vec2f(q.x*sign(ray.z),roseHeight-q.y)/roseRadius;
        if(dot(plate,plate)>1.){
            return vec3f(select(.031,.673,ray.z<0.&&abs(q.x)<2.14&&q.y<6.26));
        }
        uv=.5+.5*plate;
        panel=57;
    }
    // Finite solar disc. The further the illuminated object is from the
    // glass, the broader the edges of the transmitted pattern become.
    let level=mip+log2(1.+.477*t);
    let piece=textureSampleLevel(panels,linearEdge,uv,panel,level).rgb;
    return .031+1.48*piece;
}

fn galleryDust(ray:vec3f,end:f32,pixel:vec2f)->vec3f {
    let origin=f.eye-nave;
    if(any(abs(origin.xz)>vec2f(12.,17.))||origin.y<-.5||origin.y>18.){return vec3f(0.);}
    let n=select(7,13,f.quality>.87);
    let step=min(end,29.)/f32(n);
    let rnd=hash(pixel+f.tick*vec2f(2.35,1.34));
    var sum=vec3f(0.);
    for(var i=0;i<n;i++){
        let t=(f32(i)+rnd)*step;
        let p=origin+t*ray;
        if(!insideGallery(p)){continue;}
        let q=sunCoord(nave+p,0);
        var light=0.;
        if(inside(q.xy,.002)){light=shadowTest(q,0);}
        else{light=shadowTest(sunCoord(nave+p,1),1);}
        if(light<.001){continue;}
        let fleck=textureSampleLevel(noises,linearRepeat,p.xz*.144+.116*p.y+f.time*.011,2.).g;
        sum+=light*(.657+.671*fleck)*transmission(p,1.79);
    }
    let anisotropy=pow(saturate(dot(ray,f.sun)),8.);
    let glow=mix(vec3f(.71),vec3f(1.),f.day);
    return glow*sum*step*(.00751+.0187*anisotropy)*f.direct*(1.-.717*f.storm);
}
