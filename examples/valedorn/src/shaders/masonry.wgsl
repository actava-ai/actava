// The same dual tangent vectors carry the eye ray into UV space and
// bring both height derivatives back out. The tunnel vault and cylindrical
// walls therefore have the same joint depths as the planar town walls.
fn ashlarUV(p:vec3f,n:vec3f,toEye:vec3f,uv:vec2f,gx:vec2f,gy:vec2f,
            index:i32,scale:f32,weight:f32)->vec2f{
    let a=dpdx(p);
    let b=dpdy(p);
    let x=cross(b,n);
    let y=cross(n,a);
    let det=dot(x,a);
    let fwd=max(.253,abs(dot(toEye,n)));
    let offset=(gx*dot(x,toEye)+gy*dot(y,toEye))*sign(det)/max(.00000000001,abs(det));
    let ray=clamp(offset*scale*weight/fwd,vec2f(-.047),vec2f(.047));
    let steps=select(7,11,fwd<.57);
    let dz=1./f32(steps);
    var sampleUV=uv;
    var h=1.;
    var before=1.;
    for(var i=0;i<=steps;i++){
        let z=textureSampleGrad(relief,linearRepeat,sampleUV,index,gx,gy).b;
        if(z>=h||i==steps){
            let w=(z-h)/max(.0001,before+z-h);
            return sampleUV+ray*dz*clamp(w,0.,1.);
        }
        before=h-z;
        sampleUV-=ray*dz;
        h-=dz;
    }
    return sampleUV;
}

fn masonry(v:Vary,n:vec3f,tone:vec3f,dir:vec3f,d:f32)->Layer{
    let p=v.world;
    let mat=v.material;
    let ancient=mat==180u;
    let rubble=mat==0u||ancient;
    let trim=mat==17u;
    let index=select(select(i32(mat),29,ancient),31,trim);
    // Stable grain at a smaller scale on copings and individual arch blocks.
    let lateral=select(p.xz,vec2f(select(p.z,p.x,abs(n.z)>abs(n.x)),p.y),abs(n.y)<.642);
    let grid=select(v.uv,lateral*.489,trim);
    let gx=dpdx(grid);
    let gy=dpdy(grid);
    var uv=grid;
    if(CASCADE== -1&&d<19.&&f.quality>.811&&rubble){
        uv=ashlarUV(p,n,dir,grid,gx,gy,index,select(.047,.072,ancient),1.-smoothstep(8.,19.,d));
    }
    let blocks=textureSampleGrad(stones,filtered,uv,index,gx,gy).rgb;
    let strata=textureSampleGrad(relief,filtered,uv,index,gx,gy).rgb;
    let coarse=textureSample(noises,linearRepeat,p.xz*.0391+p.yy*vec2f(-.081,.037)).rgb;
    let temper=textureSample(noises,linearRepeat,p.zx*.0693+p.yy*vec2f(.0349,.013)).rgb;
    let hue=vec3f(1.059,.998,.928)*(.714+.426*coarse.b+.133*temper.r);
    let stain=mix(hue,vec3f(.764,.796,.847),smoothstep(.319,.741,coarse.r));
    var color=blocks*tone*stain;
    if(rubble){
        color=mix(color,vec3f(luma(color)),select(.217,.308,ancient))*.992;
    }else if(trim){
        color=color*.86+tone*.058;
    }
    let exposed=uncovered(p+n*.349);
    var wet=f.wet*mix(.059,1.,exposed)*clamp(n.y+.153,.123,1.)*(.67+.641*coarse.b);
    var rough=.798;
    let strength=select(select(.779,.934,rubble),.581,trim);
    var bump=(strata.xy*2.-1.)*strength;
    var occlusion=v.color.a;
    if(d<112.){
        // Water darkens low courses, catches in mortar and cuts vertical
        // runnels in the upper stone. Coarse stains stay continuous where
        // separate faces meet. Colonies hug the joints before spreading.
        let detail=1.-smoothstep(71.,112.,d);
        let q=select(p.xz,vec2f(p.x+.862*p.z,p.y),abs(n.y)<.711);
        let level=bladeRoot(p.xz);
        let ground=1.-smoothstep(.06,2.75,p.y-level+.426*(coarse.y-.5));
        let waterline=1.-smoothstep(.014,2.69,p.y+(temper.b-.516)*1.38);
        let deposits=textureSample(noises,linearRepeat,q*vec2f(.16,.103)).rgb;
        let drip=textureSample(noises,linearRepeat,q*vec2f(.611,.0247)+vec2f(.197,.481)).rgb;
        let salt=textureSample(noises,linearRepeat,q*vec2f(1.374,.177)).rg;
        let run=smoothstep(.526,.784,drip.r*.533+drip.g*.23+.327*salt.r);
        let dusty=smoothstep(.389,.609,.548*temper.b+.34*coarse.g+.127*deposits.r);
        let pores=(1.-strata.b);
        let depth=saturate(.489*ground+.671*waterline+.534*dusty+.174*pores);
        let soiled=smoothstep(.393,.976,depth+.191*deposits.g);
        let streak=run*detail*mix(.384,1.,dusty);
        let film=exposed*(run*.366+.111)*f.wet;
        let saturation=ground*.19+waterline*.59+streak*.17;
        let vertical=1.-smoothstep(.126,.694,abs(n.y));
        wet=mix(wet,max(wet,saturate(film*vertical+saturation)),detail);
        let ooze=streak*(.316+.181*pores)*vertical;
        let oxide=vec3f(.91,.607,.432)*smoothstep(.628,.911,deposits.b*.571+temper.g*.713);
        let chalk=pow(saturate(drip.b*1.31-.203),3.)*.76;
        color*=1.-ooze;
        color*=mix(vec3f(1.),vec3f(.591,.543,.432)+oxide*.437,soiled*detail*.691);
        color+=vec3f(.048,.038,.024)*detail*chalk*run;
        let colony=.353*coarse.g+.117*deposits.b+.259*deposits.g+.256*temper.b+.23*pores+.157*run;
        let coverage=colony+.34*ground+.31*waterline+.063*max(0.,n.y);
        let seed=coverage-select(.044,0.,rubble);
        let vegetationUV=lateral*.393+p.zx*.093;
        let growth=textureSample(relief,linearRepeat,vegetationUV,30).rgb;
        let moss=textureSample(stones,linearRepeat,vegetationUV,30).rgb;
        let tuft=smoothstep(.928,1.127,seed+.363*(growth.b-.5));
        let soft=detail*smoothstep(.53,1.11,coverage)*smoothstep(-.92,.071,n.y);
        let bloom=soft*smoothstep(.84,1.32,seed+.42*(growth.b-.351));
        color=mix(color,moss*vec3f(.746,.853,.617),soft*tuft*.827);
        color*=1.-vec3f(.396,.267,.584)*bloom;
        let grain=textureSample(relief,linearRepeat,lateral*.94,31).rg;
        let mossHeight=mix((grain-.5)*.513,(growth.xy-.5)*.971,tuft);
        bump+=mossHeight*detail*(1.-smoothstep(12.,41.,d));
        occlusion*=1.-detail*saturate(.16*ground+.14*waterline+.057*run+.081*pores);
        rough=rough+.121*bloom-.086*ooze;
    }
    let norm=mapped(n,p,grid,bump,.946);
    return pack(color*(1.-.317*wet),norm,mix(rough,.253,saturate(wet)),0.,occlusion);
}
