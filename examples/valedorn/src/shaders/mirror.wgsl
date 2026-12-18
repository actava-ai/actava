// A second perspective reflected about Y=0. Clip the submerged geometry and
// keep optical distance in alpha for parallax on the two moving wave fields.
@group(2) @binding(0) var sunmap:texture_depth_2d_array;
@group(2) @binding(1) var comparison:sampler_comparison;
@group(2) @binding(2) var<storage,read> beacons:array<vec4f>;
@fragment fn mirrorImage(v:Vary)->@location(0) vec4f {
    let probe=CASCADE== -4;
    let street=CASCADE== -3;
    let floorY=select(-.024,f.puddles+.009,street);
    if(v.world.y < floorY||v.material==24u){discard;}
    let p=v.world;
    let eye=select(f.eye*vec3f(1.,-1.,1.)+vec3f(0.,select(0.,2.*f.puddles,street),0.),f.capture,probe);
    let d=distance(eye,p);
    var tex:Layer;
    if(v.material==22u||v.material==23u){tex=soilAt(v);}
    else{tex=snowCoat(v,layerAt(v));}
    let n=decode(tex.form.xy);
    let base=tex.dye.rgb*tex.dye.rgb;
    let kind=round(tex.form.z*255.);
    let albedo=base*tex.form.w;
    let leaf=kind==1.;
    let light=dot(n,f.sun);
    let sun=select(sunVisibility(p,n,d),saturate(2.*tex.dye.w-1.),kind==20.);
    let shade=select(max(0.,light),.19+.76*abs(light),leaf)*sun*mix(.76,1.,cloudShade(p));
    let ambient=ambientLight(p,n);
    var lit=albedo*(ambient+f.direct*shade/PI);
    if(kind==23.){lit+=base*(.891+3.21*f.day);}
    if(kind==21.){lit=base;}
    if(kind==18.){lit+=base*3.7;}
    if(kind==5.){lit+=base*(2.3-1.64*f.day);}
    if(kind==6.){lit+=base*5.7;}
    if(d<47.&&f.lights>0.){
        let tile=lampTile(p);
        var activeLamps=u32(beacons[tile.x][tile.y]);
        while(activeLamps!=0u){
            let i=i32(firstTrailingBit(activeLamps));
            activeLamps&=activeLamps-1u;
            let a=beacons[i*2];
            let l=a.xyz-p;
            let d2=dot(l,l);
            if(d2<a.w){
                let power=beacons[i*2+1];
                let lightColor=power.rgb*lampVisibility(power.w,-l,d2,a.w,n)*square(1.-d2/a.w)/(.28+d2);
                lit+=albedo*lightColor*(saturate(dot(n,l)*inverseSqrt(d2+.0001))+.08)/PI;
            }
        }
    }
    let air=mix(vec3f(.357,.516,.682),vec3f(.63,.591,.452),pow(saturate(dot((p-eye)/d,f.sun)),3.));
    let hazeWeight=(1.-exp(-max(0.,d-7.)*(.00121+.00248*f.storm)));
    return vec4f(mix(lit,air*f.day+.021,hazeWeight),d);
}
