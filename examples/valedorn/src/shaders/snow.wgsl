// The snow field follows the exposed side of the mountains. Sastrugi
// run with the prevailing wind, crossing both the terrain and the ledges.
@group(1) @binding(11) var pressed:texture_2d<f32>;
fn snowDetails(p:vec3f,base:vec3f,normal:vec3f,under:vec3f,rough:f32,mask:f32,footway:f32,blocks:f32,ao:f32,kind:f32)->Layer{
    let xz=p.xz+vec2f(.13,.26)*p.y;
    let drifts=textureSample(noises,linearRepeat,xz*.019);
    let large=textureSample(relief,linearRepeat,xz*.038,26).rgb;
    let snow=textureSample(stones,linearRepeat,xz*.231,26).rgb;
    let small=textureSample(relief,linearRepeat,xz*.231,26).rgb;
    let noise=drifts.g*.351+drifts.b*.133+.417*large.b+.277*small.b;
    let marble=footway*select(.651,.778,blocks>.22);
    let slope=smoothstep(.246,.813,normal.y+.279*(noise-.513));
    let wind=smoothstep(.153,.948,mask+noise*.916-.531-marble);
    var flake=normalize(normal+vec3f(large.x-.5,0.,large.y-.5)*.433+vec3f(small.x-.5,0.,small.y-.5)*.318);
    var powder=mix(snow,vec3f(.786,.821,.847),.561)*(.779+.249*large.b+.116*drifts.g);
    var satin=.894;
    let cold=mask*slope;
    var amount=wind*slope;
    let d=length(p-f.eye);
    var c=base;
    var n=under;
    var r=rough;
    var code=kind;
    var occlusion=ao;
    if(footway>.013){
        // The tracks have two different materials. Ice is translucent,
        // weathered, and more reflective than newly compacted powder.
        let a=textureSample(stones,linearRepeat,xz*.164,27).rgb;
        let b=textureSample(relief,linearRepeat,xz*.164,27).rgb;
        let polished=footway*cold*smoothstep(.251,.713,.69-noise*.41+.411*drifts.a);
        c=mix(base,a*(.66+base*.699),polished);
        r=mix(r,.146+.294*b.b,polished);
        n=normalize(mix(under,normal+vec3f(b.x-.5,0.,b.y-.5)*.941,polished*.769));
        code=select(code,25.,polished>.415);
        let pressure=footway*mask;
        satin-=pressure*.279;
        powder*=1.-pressure*.179;
        flake=normalize(mix(flake,under,.131*pressure));
    }
    // Packed footprints. The finite differences also capture the narrow
    // hollow behind the toe irons and the prongs of a horseshoe.
    let reach=distance(f.player.xz,p.xz);
    if(reach<9.89&&d<24.31){
        let uv=p.xz/imprintSpan;
        let unit=vec2f(1./imprintSize,0.);
        let stamp=textureSampleLevel(pressed,linearRepeat,uv,0.).r;
        let spread=1.-smoothstep(8.,9.86,reach);
        let u=textureSampleLevel(pressed,linearRepeat,uv+unit.xy,0.).r-textureSampleLevel(pressed,linearRepeat,uv-unit.xy,0.).r;
        let v=textureSampleLevel(pressed,linearRepeat,uv+unit.yx,0.).r-textureSampleLevel(pressed,linearRepeat,uv-unit.yx,0.).r;
        let depth=spread*stamp;
        let cut=vec3f(u,0.,v)*spread*1.15;
        // Loose crystals pile up at the leading edge of the impression.
        // Inside the print the compacted surface is deeper and bluer.
        let loose=smoothstep(.041,.74,length(cut))*(1.-smoothstep(.029,.46,stamp));
        let ridge=loose*mask*(.071+.203*large.z+.267*small.z);
        let edge=vec3f(.843,.917,.989);
        powder=mix(powder*(1.-vec3f(.627,.543,.446)*depth),edge,ridge);
        c=mix(c*(1.-.251*depth),edge,ridge*.427);
        occlusion*=1.-.226*depth;
        flake=normalize(flake+cut*1.33);
        n=normalize(n+cut*mask);
        satin=mix(satin,.539,depth);
        r=mix(r,.582,depth);
    }
    let icy=mix(c,powder,amount);
    let face=normalize(mix(n,flake,amount));
    return pack(icy,face,mix(r,satin,amount),select(code,26.,amount>.417),occlusion);
}

fn snowCoat(v:Vary,layer:Layer)->Layer{
    let p=v.world;
    let mat=v.material;
    // High roofs carry a cornice while protected timber stays dry.
    if(p.z> -209.||p.y<21.||mat==169u){return layer;}
    let cold=winter(p);
    if(cold<=.017){return layer;}
    let normal=normalize(v.normal);
    let n=decode(layer.form.xy);
    let base=layer.dye.rgb*layer.dye.rgb;
    let code=round(layer.form.z*255.);
    if(mat==1u){
        return snowDetails(p,base,normal,n,layer.dye.w,cold,.719,1.,layer.form.w,code);
    }
    let plant=(mat>=32u&&mat<=42u)||(mat>=60u&&mat<=66u)||mat==70u||mat==71u||mat==112u||mat==72u;
    let rock=mat==114u||mat==5u;
    let wall=mat==13u||mat==17u||mat==0u||mat==2u||mat==4u||mat==14u||mat==160u||mat==161u;
    if(!(wall||rock||plant)){return layer;}
    if(rock&&normal.y>.153&&distance(p,f.eye)<97.){
        return snowDetails(p,base,normal,n,layer.dye.w,cold,0.,0.,layer.form.w,code);
    }
    let q=p.xz+vec2f(.641,.371)*p.y;
    let zone=textureSample(noises,linearRepeat,q*.073);
    let snow=textureSample(relief,linearRepeat,q*.21,26).rgb;
    let cloud=.33*zone.r+.687*zone.b+.343*snow.b;
    let up=smoothstep(.219,.792,normal.y+.57*(cloud-.73));
    var cover=cold*up;
    if(wall){cover*=.21+.79*uncovered(p);}
    if(plant){
        // Wind strips the lower side of the bough and accumulates
        // clumps on the horizontal needles near the branch tip.
        let distant=mat==38u||mat==39u||(mat>=62u&&mat<=65u);
        let ice=select(.451,.65,distant)+.48*(cloud-.68)+.36*(v.color.a-.631);
        let crimp=.437*textureSample(noises,linearRepeat,q*.271).r;
        let tip=.086*normal.y+select(.174,.093,distant)*v.uv.y;
        cover=cold*smoothstep(.753,1.166,ice+crimp+tip);
    }
    let tint=vec3f(.737,.816,.923)*(.651+.427*snow.z+.196*cloud);
    let facet=normalize(normal+vec3f(snow.x-.5,0.,snow.y-.5)*.843);
    let hue=mix(base,tint,cover);
    let outN=normalize(mix(n,facet,min(.928,cover)));
    return pack(hue,outN,mix(layer.dye.w,.873,cover),select(code,26.,cover>.551&&!plant),layer.form.w);
}
