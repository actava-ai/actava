struct Layer {
 @location(0) dye:vec4f,
 @location(1) form:vec4f,
 @location(2) velocity:vec2f
}
fn pack(color:vec3f,n:vec3f,rough:f32,kind:f32,ao:f32)->Layer{
    return Layer(vec4f(sqrt(max(vec3f(.0001),color)),rough),vec4f(encode(n),kind/255.,ao),vec2f(0.));
}
fn mapped(n:vec3f,pos:vec3f,uv:vec2f,bump:vec2f,strength:f32)->vec3f{
    let a=dpdx(pos);
    let b=dpdy(pos);
    let u=dpdx(uv);
    let v=dpdy(uv);
    let e=cross(b,n);
    let g=cross(n,a);
    let x=e*u.x+g*v.x;
    let y=e*u.y+g*v.y;
    let unit=inverseSqrt(max(.000000000001,max(dot(x,x),dot(y,y))));
    // Screen Y increases downwards. Match the signed UV derivatives on
    // both sides of a face before applying the two height derivatives.
    let orient=select(-1.,1.,dot(cross(a,b),n)>0.);
    return normalize(n*sqrt(max(.14,1.-dot(bump,bump)))+strength*orient*unit*(bump.x*x+bump.y*y));
}
fn ripples(p:vec2f)->vec2f {
    let cell=floor(p);
    let phase=hash(cell);
    let v=fract(p)-.5+(vec2f(hash(cell*.71),hash(cell*.96))-.5)*.32;
    let dt=fract(f.time*1.63+phase);
    let r=length(v)-dt*.42;
    return v*cos(r*109.)*exp(-abs(r)*34.)*(1.-dt)*f.rain;
}
struct Paving { color:vec3f, n:vec3f, rough:f32 }
fn pavement(p:vec3f,n:vec3f,tex:vec2f,other:vec4f,d:f32)->Paving {
    var uv=tex;
    let gx=dpdx(uv);let gy=dpdy(uv);
    let toEye=normalize(f.eye-p);
    if(d<17.&&n.y>.62) {
        // Bounded parallax traversal for the recessed joints and worn edges.
        let hStep=.125;
        let shift=toEye.xz*.00113/max(.34,toEye.y);
        var depth=1.;
        for(var i=0;i<8;i++){
            let h=textureSampleGrad(relief,linearRepeat,uv,1,gx,gy).b;
            if(h>=depth){break;}
            uv-=shift;
            depth-=hStep;
        }
        uv=mix(uv,tex,smoothstep(8.,17.,d));
    }
    let stone=textureSampleGrad(stones,filtered,uv,1,gx,gy).rgb;
    let height=textureSampleGrad(relief,filtered,uv,1,gx,gy).rgb;
    let broken=textureSample(noises,linearRepeat,p.xz*.097).rg;
    let pool=textureSample(noises,linearRepeat,p.xz*.012+vec2f(.297,.455)).rb;
    let wear=other.x*.72+broken.y*.28;
    let exposed=rainExposure(p);
    let damp=f.wet*exposed;
    let coat=saturate(damp*(.64+.85*wear));
    // The water level changes slowly over many stones. Rims darken before
    // the low joints fill and the final film covers the crowns of the setts.
    let basin=textureSample(noises,linearRepeat,p.xz*.042+vec2f(.78,.213)).g;
    let level=basin*.29+other.x*.29+broken.y*.16+pool.r*.19+pool.g*.07+
        (damp-.846)*.261+f.rain*exposed*.083;
    let water=smoothstep(.43,.51,level-.132*height.b)*smoothstep(.917,.987,n.y)*smoothstep(.2,.914,exposed);
    let base=stone*(.96+(.5-other.g)*.26)*(1.-.493*coat)*(1.-water*.351);
    let nm=mapped(n,p,tex,height.xy*2.-1.,.76);
    var drops=vec2f(0.);
    if(f.rain>.05&&d<18.&&exposed>.58){drops=(ripples(p.xz*2.65)+ripples(p.xz*3.3))*.179;}
    let wetN=normalize(mix(nm,n,water*.981)+vec3f(drops.x,0,drops.y));
    return Paving(base,wetN,mix(mix(.834,.338,coat),.079,water));
}
@fragment fn terrain(v:Vary)->Layer {return soilAt(v);}
struct RockFace{color:vec3f,n:vec3f}
fn brokenStone(p:vec3f,n:vec3f,grain:vec4f,strata:vec4f)->RockFace{
    // World-space joints continue across the contact between the ground and
    // the meshes. Separate bed and grit scales hide the projection seams.
    let q=p*.067+vec3f(.093,.067,.094)*(strata.xzy-.5);
    let du=q.zy+vec2f(.069*q.y,.19*q.z-.064*q.x);
    let dv=q.xy+vec2f(-.063*q.y,-.087*q.x+.106*q.z);
    let a=textureSample(stones,filtered,du,16).rgb;
    let b=textureSample(stones,filtered,dv,16).rgb;
    let g=textureSample(stones,filtered,q.xz,16).rgb;
    let ah=textureSample(relief,linearRepeat,du,16).rgb;
    let bh=textureSample(relief,linearRepeat,dv,16).rgb;
    let gh=textureSample(relief,linearRepeat,q.xz,16).rgb;
    let weights=pow(abs(n),vec3f(4.31));
    let w=weights/max(.001,dot(weights,vec3f(1.)));
    let r=w.x*a+w.y*g+w.z*b;
    let cut=ah.b*w.x+gh.b*w.y+bh.b*w.z;
    let dust=vec2f((p.x*.672+p.z*.784-p.y*.129)*.316,(p.y+p.x*.177+p.z*.31)*.28);
    let chips=textureSample(stones,linearRepeat,dust,5).rgb;
    let pebble=textureSample(relief,linearRepeat,dust,5).rg;
    let cliff=r*(.75+.619*strata.r)*mix(vec3f(.864,.836,.817),vec3f(.969,1.01,1.052),grain.y);
    let lichen=smoothstep(.516,.92,max(n.y,.0)*.475+.61*grain.r+.56*strata.g-.254*cut);
    let hues=mix(vec3f(1.),vec3f(.498,.683,.345),lichen);
    let color=cliff*(.667+chips*1.75)*hues;
    let pn=vec3f(gh.x-.5,0.,gh.y-.5)*w.y+vec3f(0.,ah.y-.5,ah.x-.5)*w.x+
       vec3f(bh.x-.5,bh.y-.5,0.)*w.z;
    let m=pn*1.764+vec3f(pebble.x-.5,pebble.y-.5,pebble.x-.5)*.544;
    return RockFace(color,normalize(n+m-n*dot(n,m)));
}
fn soilAt(v:Vary)->Layer {
    let p=v.world;
    let n=normalize(v.normal);
    let d=distance(f.eye,p);
    let uv=p.xz;
    let strata=textureSample(noises,linearRepeat,(p.xz+p.y*vec2f(.8,.47))*.0024);
    let grain=textureSample(noises,linearRepeat,uv*.036);
    let grade=textureSample(noises,linearRepeat,p.xz*.0063);

    let knoll=clamp(n.y+.11*(grain.b-.47)+.21*(strata.b-.5),0.,1.);
    let facets=normalize(cross(dpdy(p),dpdx(p)));
    if(v.material==23u){
        let ice=textureSample(glacier,filtered,(p.xz/4.5+1024.5)/2049.);
        let uvn=2.*ice.rg-1.;
        let n2=dot(uvn,uvn);
        let reliefN=vec3f(2.*uvn.x,1.-n2,2.*uvn.y)/(1.+n2);
        let exposed=normalize(mix(normalize(n*.77+facets*.23),reliefN,.82));
        let breccia=vec2f(.79*p.x+.62*p.z,p.y+p.x*.217+p.z*.114);
        let rockUV=breccia*.00734+strata.rg*.204+grade.gb*.021;
        let stone=textureSample(stones,linearRepeat,rockUV,16).rgb;
        let coarse=textureSample(relief,linearRepeat,rockUV,16).rgb;
        let grit=textureSample(stones,linearRepeat,breccia*.031,5).rgb;
        let mottle=clamp(.51+(coarse.b-.51)*1.045+(grain.g-.5)*.84+(grade.b-.5)*.81,0.,1.);
        let margin=(mottle-.47)*.891+(grade.r-.5)*.71;
        let snow=smoothstep(.119,.727,ice.b+(margin-.027)*smoothstep(.01,.29,ice.b));
        let spurs=mix(vec3f(.468,.501,.569),vec3f(.841,.821,.736),smoothstep(.21,.84,grade.r+.194*mottle));
        let rock=stone*spurs*(.378+grit*1.98)*(.644+.826*mottle);
        let woodland=smoothstep(.61,.89,exposed.y)*(.71+grade.g*.5)*(1.-smoothstep(78.,248.,p.y));
        let timber=mix(vec3f(.022,.033,.019),vec3f(.08,.096,.047),mottle);
        let surface=mix(rock,timber,woodland);
        let frost=mix(vec3f(.416,.516,.633),vec3f(.873,.917,.981),.118+.637*ice.b+.151*mottle+.083*exposed.y);
        let displaced=vec3f(coarse.r-.5,0.,coarse.g-.5)*(1.356-.964*snow);
        let normal=normalize(exposed+displaced-exposed*dot(exposed,displaced));
        let blocked=(1.-exposed.y)*.157+.121*(1.-mottle)+.162*(1.-v.color.x);
        return pack(mix(surface,frost,snow),normal,.5+.5*v.color.x,20.,1.-blocked);
    }
    let terrainUV=(p.xz/.75+768.5)/1537.;
    let map=textureSample(ground,linearEdge,terrainUV);
    let beneath=textureSampleLevel(skyAccess,linearEdge,terrainUV,0.);
    let fromSky=beneath.r;
    let asphalt=smoothstep(.12,.88,map.r+(grain.a-.5)*.48);
    let track=smoothstep(.018,.98,map.g+.53*(grain.a-.4));
    let dirt=textureSample(stones,filtered,uv*.285,6).rgb;
    let soil=textureSample(relief,linearRepeat,uv*.285,6).rgb;
    let turf=textureSample(stones,filtered,uv*.268,7).rgb;
    let turfH=textureSample(relief,linearRepeat,uv*.268,7).rgb;
    let steep=1.-smoothstep(.561,.887,knoll+(soil.b-.5)*.18);
    let beach=1.-smoothstep(.26,2.27,p.y+(.5-grain.g)*1.35);
    let path=saturate(max(track,max(beach,map.a*.94))+.6*(grain.x-.56)+.19*(grain.b-.5));
    let clearing=mix(turf*vec3f(.79,.947,.665),dirt,path);
    let lush=mix(vec3f(.71,.793,.58),vec3f(1.01,1.098,.87),grade.g)*(.7+.48*grain.g);
    var wild=clearing*lush;
    let gravel=mix(turfH,soil,path);
    var normal=normalize(n+vec3f(gravel.x-.5,0.,gravel.y-.5)*1.296);
    if(steep>.003){
        let stone=brokenStone(p,n,grain,strata);
        wild=mix(wild,stone.color,steep);
        normal=normalize(mix(normal,stone.n,steep));
    }
    let needles=map.b*smoothstep(.017,.78,1.-fromSky)*smoothstep(.57,.89,knoll);
    var leafMould=mix(wild,dirt*vec3f(.874,.763,.634),needles);
    if(beneath.g>.003&&d<88.){
        let decay=(.117+map.b*.966)*(1.-saturate(asphalt*2.+track*1.74+map.a*1.17));
        let landfall=uv*.517+grade.rg*.031;
        let layers=textureSample(stones,filtered,landfall,21).rgb;
        let rolls=textureSample(relief,filtered,landfall,21).rgb;
        let spread=grain.g*.246+.132*grade.b+.173*rolls.b+.085*grain.a;
        let drift=smoothstep(.397,.878,beneath.g*.704+spread);
        let litter=drift*decay*(1.-smoothstep(56.,88.,d))*smoothstep(.61,.884,knoll);
        leafMould=mix(leafMould,layers*vec3f(.852,.877,.724),litter);
        normal=normalize(mix(normal,n+vec3f(rolls.x-.5,0.,rolls.y-.5)*1.387,litter));
    }
    var color=leafMould*(1.-map.b*.14)*(.86+.26*grain.r)*(1.-.24*f.wet);
    var rough=mix(.955,.721,f.wet*.78+path*.207);
    let mud=smoothstep(.637,.86,grade.g*.46+grain.y*.34+.2*gravel.b)*track;
    rough=mix(rough,.391,mud*f.wet);
    if(asphalt>.001) {
        let cob=pavement(p,n,uv*.249,grain,d);
        color=mix(color,cob.color,asphalt);
        normal=normalize(mix(normal,cob.n,asphalt));
        rough=mix(rough,cob.rough,asphalt);
    }
    if(p.z< -209.&&p.y>21.){
        let cold=winter(p);
        if(cold>.015){
            let albedo=color*vec3f(1.,1.047,1.113);
            return snowDetails(p,albedo,n,normal,rough,cold,max(track,asphalt*.87),asphalt,fromSky,13.);
        }
    }
    let damp=1.-smoothstep(.01,.63,p.y+grain.b*.16);
    return pack(color*(1.-.55*damp),normal,mix(rough,.22,damp),select(select(14.,13.,asphalt<.08&&damp<.02),9.,d>63.&&asphalt<.02&&damp<.02),(.99-map.b*.091)*fromSky);
}
@fragment fn surface(v:Vary)->Layer {
    var spark=0.;
    if(v.fade>2.){
        let u=v.fade-3.;
        let weight=select(u,1.-u,f.osric.w>0.);
        let cells=textureSampleLevel(noises,linearRepeat,
            vec2f(v.world.x*.581+v.world.z*.317,v.world.y*.478-f.time*.342),0.);
        let wave=.646*(v.world.y-117.)/3.26+.24*cells.g+.17*cells.r-.021;
        let edge=(wave-weight)*f.osric.w;
        if(edge>.071||hash(floor(v.clip.xy)+floor(f.tick*.5))<smoothstep(-.06,.076,edge)){discard;}
        spark=1.-smoothstep(.006,.126,abs(edge));
    }else if(abs(v.fade)>.01){
        let remote=v.fade<0.||v.material==38u||v.material==39u||(v.material>=62u&&v.material<=65u);
        let dart=hash(floor(v.clip.xy)+floor(f.tick*.5));
        if(select(dart,1.-dart,remote)<abs(v.fade)){discard;}
    }
    // Branches often lie in front of the lens even when the tree trunk
    // is metres from the camera boom. Clear only the part of the canopy
    // between the lens and the shoulders, retaining full shadows and roots.
    let mat=v.material;
    let twig=mat==8u||mat==32u||mat==33u||mat==60u||mat==61u||mat==66u||mat==70u||mat==71u;
    if(twig&&f.focus>=0.&&v.clip.w>.083){
        let direction=f.subject-f.eye;
        let span=max(.001,dot(direction,direction));
        let delta=v.world-f.eye;
        let u=dot(delta,direction)/span;
        if(u<1.13){
            let gap=delta-direction*clamp(u,0.,1.);
            let reach=mix(.815,1.393,clamp(u,0.,1.));
            let fall=1.-smoothstep(.61,1.143,dot(gap,gap)/(reach*reach));
            let near=1.-smoothstep(.44,1.31,dot(delta,delta));
            let fade=max(near,fall*(1.-smoothstep(.969,1.123,u)));
            if(fade>.002&&hash(floor(v.clip.xy)+floor(f.tick*.5))<fade){discard;}
        }
    }
    var layer=snowCoat(v,layerAt(v));
    if(spark>.19){
        let rim=select(vec3f(1.,.46,.091),vec3f(.233,.827,1.),f.osric.w>0.);
        layer=pack(mix(.137*layer.dye.rgb,rim,spark*spark),decode(layer.form.rg),.22,18.,1.);
    }
    if(f.frost.w+f.osric.x>.0001&&abs(v.world.y-117.)<.147&&v.normal.y>.46){
        let point=v.world.xz-f.frost.xy;
        let r=length(point);
        let swirl=textureSampleLevel(noises,linearRepeat,point*.274,0.);
        let veins=textureSampleLevel(relief,linearRepeat,point*.721,27,0.);
        let offset=(swirl.g-.496)*.251+(veins.r-.491)*.107;
        let d=r+offset;
        let phase=d-f.frost.z;
        let rune=pow(.5+.5*cos(9.*atan2(point.x,point.y)+swirl.r*1.53),6.);
        let broken=.161+smoothstep(.441,.78,veins.b)*.447+.497*rune;
        let wave=1.-smoothstep(.0,.144,abs(phase));
        let trail=smoothstep(-2.583,-.217,phase)*(1.-smoothstep(-.096,.388,phase));
        let ahead=1.-smoothstep(.271,.94,abs(phase));
        let ring=f.frost.w*(wave+.431*trail*broken+.121*ahead*veins.b);
        let pull=f.osric.x;
        let orbit=1.-smoothstep(.0,.091,abs(d-1.641-1.81*(1.-pull)));
        let gather=(1.-smoothstep(.661,4.46,d))*(.216+broken*pull);
        let heat=pull*(.819*orbit+gather*smoothstep(.417,.637,veins.b))+ring;
        let glow=vec3f(.084,.567,.85)*heat+vec3f(.683,.44,.32)*square(heat);
        if(heat>.097){
            layer=pack(layer.dye.rgb*.061+glow,decode(layer.form.rg),.157,18.,1.);
        }
    }
    if(v.prevClip.w>.001){
        layer.velocity=project(v.prevClip)-project(f.prev*vec4f(v.world,1.));
    }
    return layer;
}
fn layerAt(v:Vary)->Layer {
    let p=v.world;
    let uv=v.uv;
    var n=normalize(v.normal);
    let d=distance(f.eye,p);
    let mat=select(select(v.material,30u,v.material==125u),8u,v.material==126u);
    let tone=v.color.rgb*v.color.rgb;
    let ao=v.color.a;
    var color=tone;
    var rough=.81;
    var kind=0.;
    var optical=f.eye;
    if(CASCADE== -2){optical.y=-f.eye.y;}
    if(CASCADE== -3){optical.y=2.*f.puddles-f.eye.y;}
    if(CASCADE== -4){optical=f.capture;}
    let dir=normalize(optical-p);
    if(mat==0u||mat==13u||mat==17u||mat==180u){return masonry(v,n,tone,dir,d);}
    if(mat==24u){
        let a=textureSample(relief,linearRepeat,p.xz*.077+f.time*vec2f(.026,-.005),15).rg;
        let b=textureSample(relief,linearRepeat,p.zx*.164+f.time*vec2f(.015,.031),15).rg;
        let r=textureSample(relief,linearRepeat,p.xz*.021-f.time*vec2f(.011,.001),15).rg;
        let bump=(a-.5)*.184+(b-.5)*.143+(r-.5)*.22;
        n=normalize(vec3f(bump.x,1.,bump.y)*(1.+f.gust*.4));
        let bottom=low(vec2i(round(p.xz/.75))+768);
        color=mix(vec3f(.012,.071,.068),vec3f(.066,.165,.129),smoothstep(-4.,0.,bottom));
        let foam=(1.-smoothstep(-.5,.0,-bottom*.45+a.x*.5-.69))*smoothstep(.4,.67,b.y);
        return pack(color+.16*foam,n,.085+foam*.5,3.,.94);
    }
    if(mat==1u){
        let cob=pavement(p,n,uv,textureSample(noises,linearRepeat,p.xz*.036),d);
        return pack(cob.color*tone,cob.n,cob.rough,14.,ao);
    }
    if(v.material==125u&&f.oath>.0){
        let grain=textureSample(noises,linearRepeat,uv*vec2f(.053,.42)+vec2f(0.,f.time*-.19)).rgb;
        let rim=pow(uv.x,3.6)+.337*(1.-smoothstep(.0,.216,uv.x));
        let heat=saturate((rim+.23)*f.oath+grain.g*.42-.107);
        return pack(mix(vec3f(.094,.028,.006),vec3f(1.,.36,.027),heat),n,.173,18.,ao);
    }
    if(mat==112u){return pack(tone,n,.86,1.,ao);}
    if(v.material==126u){
        let gx=dpdx(uv);
        let gy=dpdy(uv);
        var bark=uv;
        if(d<8.5){
            // Walk down between plates. The offset is measured against
            // the tangent frame of this particular trunk, branch or root.
            let signUV=select(-1.,1.,gx.x*gy.y-gx.y*gy.x>0.);
            let around=normalize((dpdx(p)*gy.y-dpdy(p)*gx.y)*signUV+vec3f(1e-11));
            let up=normalize((dpdy(p)*gx.x-dpdx(p)*gy.x)*signUV+vec3f(1e-11));
            let slope=vec2f(dot(dir,around),dot(dir,up))/max(.37,dot(dir,n));
            let stepUV=slope*.00139*(1.-smoothstep(3.,8.5,d));
            var depth=.951;
            bark+=stepUV*2.1;
            for(var i=0;i<6;i++){
                if(textureSampleGrad(relief,filtered,bark,8,gx,gy).z>=depth){break;}
                bark-=stepUV;
                depth-=.16667;
            }
        }
        let wood=textureSampleGrad(stones,filtered,bark,8,gx,gy).rgb;
        let relief1=textureSampleGrad(relief,filtered,bark,8,gx,gy).rgb;
        let relief2=textureSampleGrad(relief,filtered,bark*3.38,8,gx*3.38,gy*3.38).rgb;
        let fissures=relief1.xy*1.864-.932+(relief2.xy-.5)*.317;
        let variation=textureSample(noises,linearRepeat,p.xz*.377+p.yy*vec2f(.064,.253)).rgb;
        let climate=textureSample(noises,linearRepeat,p.xz*.142+p.yy*vec2f(.058,.038)).rgb;
        let moss=smoothstep(.629,.862,variation.g*.643+climate.z*.541+(.83-ao)*.371+n.x*.078+n.y*.094);
        let leaf=vec3f(.103,.136,.043)*(.342+variation.b*1.73);
        let lichen=mix(wood,leaf,.798*moss);
        let coat=f.wet*max(.3,n.y*.647+.45);
        let colorB=tone*lichen*(.784+.373*relief2.b+.206*variation.x)*(1.-coat*.38);
        return pack(colorB,mapped(n,p,uv,fissures,.821),.883-.374*coat,0.,ao);
    }
    if(mat==117u||(mat>=67u&&mat<=69u)||(mat>=134u&&mat<=136u)){
        let longHair=mat>=134u;
        let card=select(i32(mat)-32,i32(mat)-100,longHair);
        // Use the coverage field for individual split ends. Their shaft
        // texture has a longer repeat than the clump that supports them.
        let scale=select(vec2f(.186,.763),vec2f(1.),mat==117u||longHair);
        let filament=uv*scale;
        var fibres=textureSampleBias(stones,filtered,filament,17,-.754).rgb;
        if(mat!=117u&&mat!=134u){
            let strand=textureSampleBias(decals,filtered,uv,card,-.754);
            if(strand.a<.344){discard;}
            fibres=mix(fibres,vec3f(.948,.841,.757)*strand.x,.739);
            n=select(n,-n,dot(n,dir)<0.);
        }
        let strands=textureSampleBias(relief,filtered,filament,17,-.619).rgb;
        let warm=mix(vec3f(.452,.411,.378),vec3f(1.223,1.287,1.386)*fibres,.756);
        let ripple=vec2f((strands.x-.5)*1.348,(strands.y-.5)*.678);
        let normal=mapped(n,p,uv,ripple,.927);
        // Follow the root-to-tip derivative instead of the mesh edges.
        // Material codes 32..255 encode azimuth in the normal's tangent plane.
        let a=dpdx(uv);
        let b=dpdy(uv);
        let t=(dpdy(p)*a.x-dpdx(p)*b.x)*select(-1.,1.,a.x*b.y-a.y*b.x>=0.);
        let x=fibreBasis(normal);
        let y=cross(normal,x);
        let theta=atan2(dot(t,y),dot(t,x)+.00000000000001);
        let code=32.+round((theta/TAU+.5)*223.);
        let lustre=select(.477+(strands.b-.5)*.246,.781+(strands.b-.5)*.203,longHair);
        let split=select(.619+.531*fibres.x+.271*strands.z,.73+.471*fibres.x+.286*strands.z,longHair);
        return pack(tone*warm*split,normal,lustre,code,ao);
    }
    if(mat==131u){
        // UVs are the polar angle around the muzzle and the distance from
        // the poll. Dye the same guard hairs throughout the white blaze.
        let a=uv.x;
        let t=uv.y;
        let mottle=textureSample(noises,linearRepeat,vec2f(a*.836,t*4.12)).rg;
        let tex=vec2f(a*.59+.064*sin(t*13.7+a*1.56),t*3.27+.061*cos(a*2.29-t*4.94));
        let hairs=textureSampleBias(stones,filtered,tex,18,-.521).rgb;
        let growth=textureSampleBias(relief,filtered,tex,18,-.719).rgb;
        let width=.063+.19*exp(-square((t-.113)*11.))+.062*exp(-square((t-.556)*21.));
        let line=.046*sin(t*14.5)+.021*sin(t*31.2)+.016*cos(t*44.862)+.009*sin(t*187.);
        let rag=(mottle.x-.5)*.122+(growth.b-.466)*.052+.02*(hairs.r-.5);
        let dist=abs(a-line)-width+rag;
        let blend=clamp(fwidth(dist)*.72,.005,.041);
        let blaze=(1.-smoothstep(-blend,blend,dist))*smoothstep(.042,.074,t+rag*.54)*(1.-smoothstep(.608,.672,t+rag*.614));
        let ivory=mix(vec3f(.816,.741,.599),vec3f(.482,.277,.216),smoothstep(.503,.681,t));
        let muzzle=smoothstep(.543,.619,t);
        let tint=mix(tone,ivory,blaze)*(.896+.213*mottle.g);
        let grain=mix(mix(hairs*vec3f(1.27,1.327,1.409),vec3f(1.),.31),vec3f(.81+.256*mottle.x),muzzle);
        let normal=mapped(n,p,tex,growth.xy-.5,.716-.452*muzzle);
        return pack(tint*grain,normal,.523+.117*(growth.b-.5)-.087*muzzle,16.,ao);
    }
    if(mat==132u){
        let q=uv+vec2f(.017*sin(f.time*1.54),.012*sin(f.time*2.6));
        let phi=atan2(q.y,q.x+.000001);
        let noise=textureSampleBias(noises,linearRepeat,vec2f(phi*.15915,length(q)*.124),-.74).rg;
        let aa=clamp(fwidth(length(q))*.62,.016,.179);
        let pupil=length(q*vec2f(1.053,1.932+1.168*f.day))+.097*(noise.g-.5);
        let body=1.-smoothstep(.836-aa,.836+aa,pupil);
        let rim=1.-smoothstep(.801,1.1,length(q));
        let pigment=(.343+.916*noise.r+.326*noise.g)*(1.08-.562*q.y);
        let eye=mix(vec3f(.017,.009,.007),tone*.586*pigment,rim);
        let shade=mix(eye,vec3f(.004,.003,.002),body);
        let cornea=mapped(n,p,uv,q*.303,.71);
        let glint=exp(-dot(q-vec2f(.195,.308),q-vec2f(.195,.308))/(.004+aa*aa))*.004/(.004+aa*aa);
        let sky=exp(-square((q.y-.224)*6.63))*exp(-square((q.x+.085)*1.71));
        return pack(shade,cornea,.784*glint+.041*sky,15.,ao);
    }
    if(mat==133u){
        let leather=textureSample(stones,filtered,uv*vec2f(.231,6.2),10).rgb;
        let grain=textureSample(relief,filtered,uv*vec2f(.231,6.2),10).rgb;
        let edge=abs(uv.x-.5);
        let purl=vec2f((edge-.367)*37.9,(fract(uv.y*123.)-.5)*2.58);
        let a=clamp(fwidth(edge)*11.,.156,.674);
        let seam=(1.-smoothstep(.764-a,.764+a,length(purl)))*(1.-smoothstep(.097,.418,fwidth(uv.x)));
        let leatherColor=tone*(.533+leather*1.033)*(.852+.41*smoothstep(.419,.49,edge));
        let highlight=vec3f(.526,.311,.154)*(.633+.41*grain.b);
        let bump=grain.xy-.5+clamp(purl,vec2f(-1.),vec2f(1.))*vec2f(.76,.61)*seam;
        return pack(mix(leatherColor,highlight,seam),mapped(n,p,uv,bump,.793),.412+.167*(grain.b-.53),0.,ao);
    }
    if(mat==137u){
        let tex=uv*vec2f(2.87,2.793);
        let hairs=textureSampleBias(stones,filtered,tex,18,-.39).rgb;
        let growth=textureSampleBias(relief,filtered,tex,18,-.479).rgb;
        let marks=textureSample(noises,linearRepeat,uv*.884).rgb;
        let nap=textureSample(relief,linearRepeat,tex*.586+marks.rg*.043,18).rgb;
        let normal=mapped(n,p,tex,(growth.xy-.5)*.713+(nap.xy-.5)*.37,.691);
        let light=.946+.137*(marks.r-.41)+.142*(marks.b-.47);
        let pigment=mix(vec3f(1.),hairs*vec3f(1.206,1.269,1.31),.559);
        return pack(tone*light*pigment,normal,.476+.139*(growth.b-.5)-.127*f.rain,16.,ao);
    }
    if(mat==118u){
        let tex=uv*vec2f(2.74,2.386);
        let hairs=textureSampleBias(stones,filtered,tex,18,-.6).rgb;
        let growth=textureSampleBias(relief,filtered,tex,18,-.737).rgb;
        let mottling=textureSample(noises,linearRepeat,uv*.497).rgb;
        let light=1.096+.341*(mottling.r-.41)+.241*(mottling.b-.47);
        let normal=mapped(n,p,tex,growth.xy-.5,.714);
        return pack(tone*hairs*light*vec3f(1.18,1.274,1.314),normal,.587+.184*(growth.b-.5),16.,ao);
    }
    if(mat==115u){
        // Eye coordinates are centimetres from the resting optical axis.
        // Micro-saccades, slight convergence and a small glance during dialogue.
        let close=select(0.,1.,f.focus>0.&&distance(p,f.subject)<.36);
        let a=dpdx(uv);
        let b=dpdy(uv);
        let det=select(-1.,1.,a.x*b.y-a.y*b.x>0.);
        let right=normalize((dpdx(p)*b.y-dpdy(p)*a.y)*det+vec3f(1e-13));
        let up=normalize((dpdy(p)*a.x-dpdx(p)*b.x)*det+vec3f(1e-13));
        let towards=clamp(vec2f(dot(dir,right),dot(dir,up)),vec2f(-.43),vec2f(.43));
        let tiny=vec2f(.046*tanh(5.3*sin(2.22*f.time+.658*cos(3.21*f.time))),.026*sin(f.time*2.831));
        // As the observer moves, the pupil is seen through the curved
        // surface, recessed behind the rim of the iris. Bend the offset
        // towards the lid, then fade it out on the sclera.
        let shift=tiny+close*f.gaze.xy;
        let q0=uv-shift;
        let q=q0+.117*towards*(1.-smoothstep(.127,.598,length(q0)));
        let radius=length(q);
        let phi=atan2(q.y,q.x+.000001);
        let fiber=textureSampleBias(noises,linearRepeat,vec2f(phi*.159155,radius*.071),-.96).rb;
        let channels=textureSampleBias(noises,linearRepeat,vec2f(phi*.16612,radius*.149),-.67).gr;
        let fleck=.194+fiber.x*.791+.319*fiber.y+.482*channels.y;
        let rim=1.-smoothstep(.409,.563,radius);
        let width=clamp(fwidth(radius)*.493,.017,.169);
        let pupil=1.-smoothstep(.264-width,.264+width,radius+f.day*.061);
        let sunlight=.403+.923*(1.-smoothstep(-.454,.146,q.y));
        let periphery=mix(vec3f(.011,.009,.007),tone*sunlight*fleck,rim);
        let ray=vec3f(.138,.074,.022)*smoothstep(.34,.74,channels.x)*exp(-square((radius-.301)*13.));
        let pigment=mix(periphery+ray*sunlight,vec3f(.0021,.0014,.0015),pupil);
        let veins=smoothstep(.625,.83,fiber.x)*smoothstep(.661,1.33,radius)*.223;
        let white=mix(vec3f(.681,.612,.566),vec3f(.654,.206,.161),.866*smoothstep(.655,1.423,radius)+veins);
        let hood=1.-.761*smoothstep(-.034,.413,uv.y+.084*uv.x*uv.x+close*.929*f.gaze.w);
        let iris=smoothstep(.594-width,.594+width,radius);
        let colorEye=mix(pigment,white,iris)*hood;
        // Extend the thin tear film around the sclera. Its roughness is
        // constant, so the roughness channel can store subpixel catchlights.
        let offset=towards*vec2f(.212,.141);
        let spot=q0-(offset+vec2f(.173,.203));
        let extra=q0-offset-vec2f(.294,.172);
        let glint=exp(-dot(spot,spot)/(.00371+width*width))*.00371/(.00371+width*width);
        let second=exp(-dot(extra,extra)/(.00131+width*width))*.00131/(.00131+width*width);
        let window=q0-(offset+vec2f(.088,.163));
        let sky=exp(-dot(window*vec2f(3.14,10.4),window*vec2f(3.14,10.4)));
        let cornea=mapped(n,p,uv,clamp(q0,vec2f(-.57),vec2f(.57))*.104,.759);
        return pack(colorEye,cornea,.977*glint+.324*second+.057*sky,15.,min(1.,ao*1.144));
    }
    if(mat==116u){
        let groove=textureSample(noises,linearRepeat,uv*vec2f(1.286,.047)).rg;
        let crease=smoothstep(.49,.807,groove.x)*.193;
        let dry=smoothstep(.227,.51,abs(uv.y-.53));
        n=mapped(n,p,uv,(groove-.5)*vec2f(.296,.081),.68);
        let light=1.+.138*dry-crease;
        let gloss=.294+.129*groove.y+.11*dry;
        return pack(tone*light,n,gloss,8.,ao);
    }
    if(mat==114u){
        let wash=textureSample(noises,linearRepeat,(p.xz+p.y*vec2f(.8,.47))*.0024);
        let grit=textureSample(noises,linearRepeat,p.xz*.036);
        let crag=brokenStone(p,n,grit,wash);
        let damp=1.-smoothstep(.01,.83,p.y+grit.b*.16);
        let dampness=max(damp,f.wet);
        return pack(crag.color*tone*(1.13-.341*dampness),crag.n,.87-.459*dampness,select(0.,9.,d>63.),ao);
    }
    if(mat==120u){
        let hide=textureSampleBias(stones,filtered,uv,19,-.647).rgb;
        let crown=textureSampleBias(relief,filtered,uv,19,-.571).rgb;
        let normal=mapped(n,p,uv,crown.xy*2.-1.,.899);
        let sheen=clamp(.621-.264*crown.b-.126*f.wet,.241,.78);
        return pack(tone*hide*vec3f(2.153,2.492,2.815),normal,sheen,0.,ao);
    }
    if(mat==121u){
        let fabric=textureSampleBias(stones,filtered,uv,20,-.538).rgb;
        let vein=textureSampleBias(relief,filtered,uv,20,-.56).rgb;
        let side=select(-n,n,dot(n,dir)>.0);
        let normal=mapped(side,p,uv,vein.xy*2.-1.,.687);
        return pack(tone*fabric*vec3f(1.27,1.648,1.947),normal,.554+vein.b*.18,17.,ao);
    }
    if(mat==123u){
        let field=vec2f(uv.x+.021*sin(uv.y*8.17),uv.y*.127);
        let stripe=textureSampleBias(relief,filtered,field,17,-.545).rgb;
        let warmth=textureSample(stones,linearRepeat,uv*vec2f(1.,2.14),11).g;
        let growth=uv.y+stripe.b*.269+warmth*.23-.254;
        let stain=mix(vec3f(.184,.196,.241),vec3f(1.358,1.246,1.267),smoothstep(-.117,.827,growth));
        let horn=tone*stain+vec3f(.154,.119,.093)*smoothstep(.597,.97,growth);
        let normal=mapped(n,p,field,stripe.xy-.5,.545);
        return pack(horn,normal,.427-.127*growth,0.,ao);
    }
    if(mat==124u){
        let beta=3.14159*(uv.y-.5);
        let xy=vec2f(sin(uv.x*6.28318)*cos(beta),sin(beta));
        let r=length(xy);
        let slit=length(xy*vec2f(4.383,1.391));
        let channels=textureSample(noises,linearRepeat,vec2f(atan2(xy.y,xy.x)*.463,r*.031)).rgb;
        let corona=pow(saturate(1.-.82*r),.715);
        let gold=mix(vec3f(.317,.029,.002),vec3f(.991,.462,.039),corona*(.718+.692*channels.x));
        let amber=smoothstep(.879,1.13,slit)*(1.-smoothstep(.669,.981,r));
        let ink=vec3f(.004,.002,.001);
        return pack(mix(ink,gold,amber),n,.128,19.,ao);
    }
    if(mat==122u){return pack(tone,n,.187,18.,ao);}
    if(mat>=138u&&mat<=140u){
        let hanging=mat==139u;
        let texCoord=uv*select(vec2f(.617),vec2f(.597,.336),hanging);
        let silk=textureSampleBias(stones,filtered,texCoord,22,-.475).rgb;
        let grain=textureSampleBias(relief,filtered,texCoord,22,-.528).rgb;
        let water=textureSample(noises,linearRepeat,(p.xz+p.y*vec2f(.17,.681))*.38);
        let wet=select(f.wet*(.19+.713*water.x),.13*f.wet,mat==140u);
        let yarn=.87+.267*grain.b;
        let along=abs(fract(uv.x)-.5);
        let edge=uv.y;
        let seam=smoothstep(.476,.496,along);
        let thick=max(fwidth(edge)*.575,.001);
        let wide=abs(edge-.873);
        let thin=abs(edge-.761);
        let stitch=abs(fract(uv.x*11.)-.5)+abs(edge-.541)*2.51;
        let piping=1.-smoothstep(.053-thick,.053+thick,wide);
        let hem=1.-smoothstep(.012-thick,.012+thick,thin);
        let chain=1.-smoothstep(.046-thick*2.,.046+thick*2.,abs(stitch-.317));
        let gilt=vec3f(.796,.391,.083)*(.59+.491*water.b);
        let trim=select(seam*.36,max(max(hem,piping),.53*chain),hanging);
        let dyed=mix(tone*silk*1.043,gilt*yarn,trim);
        let fade=mix(vec3f(1.,.927,.889),vec3f(.794,.764,.682),water.g);
        let linen=dyed*fade*(1.-wet*.277)*(.935+.154*water.r);
        let side=select(n,-n,dot(n,dir)<0.);
        let normal=mapped(side,p,texCoord,grain.xy*2.-1.,.496);
        return pack(linen,normal,.86-wet*.297,22.,ao);
    }
    if(mat>=141u&&mat<=143u){
        let paint=textureSampleBias(decals,filtered,uv,i32(mat)-92,-.71);
        if(paint.a<.327){discard;}
        let grain=textureSample(stones,linearRepeat,uv*1.737,14).rgb;
        let wear=textureSample(relief,linearRepeat,uv*1.737,14).rg;
        return pack(tone*paint.rgb*(.953+.57*grain)*(.479+.548*paint.a),mapped(n,p,uv,wear-.5,.36),.519,0.,ao);
    }
    if(mat>=144u&&mat<=147u){
        // Peel, loaves, slipware and trout use a shared atlas. Suppress
        // minification beyond the atlas gutters as the simplified props fade.
        let i=mat-144u;
        let corner=vec2f(f32(i&1u),f32(i>>1u));
        let coords=.5*(corner+.0164+.9672*clamp(uv,vec2f(0.),vec2f(1.)));
        let dx=dpdx(coords);
        let dy=dpdy(coords);
        let limit=min(.701,.012/max(max(length(dx),length(dy)),.0001));
        let paint=textureSampleGrad(stones,filtered,coords,23,dx*limit,dy*limit).rgb;
        let grain=textureSampleGrad(relief,filtered,coords,23,dx*limit,dy*limit).rgb;
        let strength=vec4f(.376,.648,.198,.583)[i];
        let gloss=vec4f(.373,.851,.231,.268)[i];
        var col=tone*paint*vec4f(1.36,1.169,1.119,1.076)[i];
        if(mat==144u){col+=.17*tone*vec3f(paint.r,paint.g,paint.g);}
        if(mat==147u){
            let ang=1.-abs(dot(n,dir));
            col*=mix(vec3f(.93,1.,1.06),vec3f(1.13,.69,.618),ang*ang);
            col+=vec3f(.013,.019,.036)*grain.b;
        }
        let surf=mapped(n,p,uv,grain.rg*2.-1.,strength);
        return pack(col,surf,gloss+.171*(.5-grain.b),0.,ao);
    }
    if(mat>=148u&&mat<=150u){
        let st=vec2f(p.x+p.z*.782,p.y-p.z*.472)*1.744;
        let mold=textureSample(noises,linearRepeat,st*.413);
        let grit=textureSample(noises,linearRepeat,st*2.313);
        let vein=(grit.r-.5)*.089+(mold.g-.5)*.132;
        let enamel=mat==149u;
        let rind=mat==148u;
        let thick=1.-abs(dot(n,dir));
        let glow=select(.094,.34,enamel)*pow(thick,2.);
        let color=tone*(.931+glow+vein*select(1.,2.976,rind));
        let surf=mapped(n,p,st,grit.gb+mold.bg*.57-.785,select(.047,.43,rind));
        let rough=select(select(.453,.68,rind),.119,enamel)+vein*.217;
        return pack(color,surf,rough,0.,ao);
    }
    if(mat==151u){
        let grain=p.xz*1.67+p.y*.424;
        let m=textureSample(noises,linearRepeat,grain);
        let t=textureSample(noises,linearRepeat,grain*3.71);
        let lines=1.-smoothstep(.011,.063,abs(m.b+t.r*.388-.591));
        let c=mix(tone*(.793+.439*t.g),vec3f(.782,.377,.252),.732*lines);
        return pack(c,mapped(n,p,grain,t.gb-.5,.317),.391,0.,ao);
    }
    if(mat==119u){return casement(v,dir,n,d);}
    if(mat==113u){
        let tuft=textureSample(noises,linearRepeat,uv*vec2f(.865,.44));
        let nap=textureSample(noises,linearRepeat,uv*vec2f(2.1,1.25));
        let lint=mapped(n,p,uv,tuft.xy+nap.rb*.53-.765,.623);
        return pack(tone*(.731+tuft.g*.41+nap.g*.104),lint,.94,12.,ao);
    }
    if((mat>=56u&&mat<=59u)||(mat>=154u&&mat<=157u)||mat==182u){
        let profile=select(i32(mat)-select(32,102,mat>=154u),64,mat==182u);
        let skin=textureSample(decals,filtered,uv,profile);
        let pore=textureSample(noises,linearRepeat,uv*vec2f(2.37,3.1)).rb;
        let poreline=textureSample(noises,linearRepeat,uv*.48).rg;
        var bump=(pore-.5)*.297+(poreline-.5)*.146;
        var gloss=clamp(skin.a*.614+.046,.327,.681);
        var painted=skin.rgb*vec3f(1.218,1.329,1.419);
        if(mat==182u&&f.gaze.z>.01){
            let mm=uv*vec2f(230.,280.)-vec2f(115.,113.);
            let t=f.gaze.z;
            let run=33.1*pow(smoothstep(.17,.981,t),1.39);
            let arc=mm.x-25.16+.183*mm.y+.716*sin(mm.y*.256);
            let trail=exp(-square(arc*.851))*(1.-smoothstep(-3.,1.,mm.y))*smoothstep(-run-1.69,-run,mm.y);
            let bulb=vec2f(arc,mm.y+run)*vec2f(.667,.418);
            let dew=(1.-smoothstep(.59,1.,dot(bulb,bulb)))*smoothstep(.0,.196,t);
            gloss=mix(gloss,.071,max(.796*trail,dew));
            bump+=bulb*dew*1.233+vec2f(.326*arc,.039)*trail;
            painted*=1.-.117*trail-.31*dew;
            painted+=vec3f(.511,.607,.744)*dew*exp(-11.*dot(bulb+vec2f(.23,.19),bulb+vec2f(.23,.19)));
        }
        let faceN=mapped(n,p,uv,bump,.67);
        return pack(tone*painted,faceN,gloss,8.,ao);
    }
    if(mat==129u||mat==130u){
        let dust=textureSample(noises,linearRepeat,p.xz*1.62+p.y*.81);
        let stripe=textureSample(noises,linearRepeat,uv*vec2f(.349,.078));
        let tube=mat==130u;
        let vein=.917+.299*dust.y+.179*stripe.r;
        let grain=(dust.zyx-.5)*.149+(stripe.rgb-.5)*.096;
        let surface=normalize(n+grain);
        let hue=select(vec3f(.864,.977,.812),vec3f(1.267,.781,.811),tube);
        return pack(color*vein*hue,surface,.787-.31*f.wet,1.,ao);
    }
    if(mat==127u||mat==128u){
        let xy=p.xz+vec2f(.487,.67)*p.y;
        let pore=textureSample(noises,linearRepeat,xy*2.657);
        let noise=textureSample(noises,linearRepeat,xy*.924);
        let stipple=textureSample(noises,linearRepeat,xy*4.282);
        if(mat==128u){
            let uv=vec2f(.66*(p.x+p.z),p.y*.934+(p.z-.487*p.x)*.431);
            let bark=textureSample(stones,filtered,uv,8).rgb;
            let grit=textureSample(relief,linearRepeat,uv,8).rg;
            let bump=normalize(n+vec3f(grit-.5,stipple.z-.5)*.647);
            let wood=color*(.31+3.27*bark)*(.714+pore.g*.53);
            return pack(wood,bump,.887-f.wet*.217,13.,ao*.627);
        }
        let cap=tone.r>tone.g*1.82;
        let gloss=select(.769,.521,cap)-f.wet*.144+.067*pore.g;
        let mote=smoothstep(.762,.918,stipple.b+.271*(pore.r-.5)+.327*(noise.g-.5));
        let hue=mix(vec3f(.934,.572,.413),vec3f(1.16,1.504,1.177),saturate(.451*noise.g+.17*stipple.r+.433*pore.g));
        let pattern=select(vec3f(1.),hue,cap);
        let vColor=mix(color*pattern,vec3f(.817,.649,.497),select(.0,mote*.893,cap));
        let bump=normalize(n+(stipple.xzy-.5)*.241+(pore.zxy-.5)*.086);
        return pack(vColor*(.416+.492*pore.b+.431*noise.a+.248*stipple.g),bump,gloss,13.,ao*(.51+.421*saturate(n.y)));
    }
    if(mat==43u||mat==66u||mat==72u){
        let fallen=textureSample(decals,filtered,uv,i32(mat)-32);
        if(fallen.a<.347){discard;}
        let stain=textureSample(noises,linearRepeat,p.xz*.162);
        let damp=saturate(f.wet*(.28+.761*stain.g));
        let hue=mix(fallen.rgb,vec3f(luma(fallen.rgb)),.213+.144*stain.b);
        let fold=normalize(n+vec3f(.103*(stain.y-.5),.086,.136*(stain.x-.5)));
        let dry=tone*hue*(.894+.24*stain.g);
        return pack(dry*(1.-.47*damp),fold,.891-.529*damp,13.,ao*.779);
    }
    if(mat==153u){
        // Black scale breaks the radiance of the yellow to red heat gradient.
        let iron=textureSample(stones,filtered,uv*vec2f(.756,.317),9).rgb;
        let relief0=textureSample(relief,filtered,uv*vec2f(.756,.317),9).rgb;
        let fines=textureSample(noises,linearRepeat,uv*vec2f(.719,.234));
        let flux=smoothstep(.581,.773,fines.g*.43+fines.r*.28+relief0.b*.42);
        let heat=saturate(1.-1.387*abs(uv.x-.654)+.147*(fines.g-.553));
        let gain=heat*heat*heat*(1.-flux*.796);
        let coal=vec3f(.034,.017,.014)*(.53+iron);
        let color=coal+vec3f(1.69,.307*heat,.016*heat*heat)*gain;
        let burn=mapped(n,p,uv,relief0.rg*2.-1.,.337);
        return pack(color,burn,.436,18.,ao);
    }
    if(mat==170u){
        let tapestry=textureSampleBias(decals,filtered,uv,63,-.445);
        if(tapestry.a<.371){discard;}
        let fold=textureSample(relief,filtered,uv*vec2f(.814,2.43),11);
        let weather=textureSample(noises,linearRepeat,uv*.733+p.xy*.003);
        let gimp=smoothstep(.129,.763,tapestry.r);
        let faced=select(n,-n,dot(n,dir)<0.);
        let fibre=mapped(faced,p,uv,2.*fold.rg-1.,.662);
        let sheen=pow(1.-abs(dot(faced,dir)),3.);
        let blanched=smoothstep(.774,1.018,.67*weather.b+.53*uv.y+.15*(fold.r-.5));
        let cloth=tone*tapestry.rgb*(.869+.313*fold.b)+vec3f(.043,.071,.077)*sheen;
        return pack(mix(cloth,vec3f(.521,.674,.847),blanched*.527),fibre,.694-.237*gimp,0.,ao);
    }
    if(mat==179u){
        let depth=clamp(uv.y,0.,1.);
        let face=select(n,-n,dot(n,dir)<0.);
        let veins=textureSample(relief,linearRepeat,uv*vec2f(1.139,.639),27);
        let brush=mapped(face,p,uv,(veins.xy-.5)*2.,.331);
        let core=pow(1.-abs(dot(dir,brush)),2.);
        let fire=square(depth)+.441*core+.239*veins.b;
        let base=mix(vec3f(.026,.127,.211),tone*(.477+core*.6),depth);
        let glint=smoothstep(.717,1.07,fire);
        return pack(base+vec3f(.053,.296,.444)*fire,brush,.097+.088*veins.b,select(25.,18.,glint>.81),ao);
    }
    if(mat==177u){
        let facet=textureSampleBias(relief,linearRepeat,uv,27,-.37).rgb;
        let n1=mapped(n,p,uv,facet.xy*2.-1.,.417);
        let facing=abs(dot(n1,dir));
        let stone=textureSample(stones,linearRepeat,uv*1.361,27).rgb;
        let core=pow(facing,3.);
        let fire=pow(saturate(dot(n1,normalize(dir+vec3f(.573,-.418,.117)))),17.);
        let inner=vec3f(.009,.043,.115)+tone*mix(stone.b,.21,.42)*(.12+.316*core);
        return pack(inner+vec3f(.17,.61,.73)*fire,n1,.138,7.,ao);
    }
    if(mat==178u){
        let vein=.43+.14*sin(p.y*2.63+f.time*4.)+.39*f.osric.y+.143*f.osric.z;
        return pack(tone*vein,n,.166,18.,ao);
    }
    if(mat==174u){
        let flare=.656+.204*cos(7.26*f.time+p.y*2.194)+.713*f.osric.y;
        return pack(tone*flare,n,.117,18.,max(.753,ao));
    }
    if(mat==175u||mat==176u){
        let grain=textureSampleBias(stones,filtered,uv,9,-.616).rgb;
        let brush=textureSampleBias(relief,filtered,uv,9,-.47).rgb;
        let shelves=textureSample(stones,linearRepeat,uv*vec2f(1.716,.72),27).rgb;
        let ice=textureSample(relief,linearRepeat,uv*vec2f(1.716,.72),27).rgb;
        let crystal=mat==176u;
        let frost=select(.76*smoothstep(.297,.951,ice.b*.691+.17*n.y+.279*brush.b),.91,crystal);
        let bloom=mix(tone*(grain+.343),tone*vec3f(.64,.831,.99)+shelves*.339,frost);
        let face=select(-n,n,dot(n,dir)>.0);
        let facet=mapped(face,p,uv,mix(brush,ice,frost*.631).xy*2.-1.,.692);
        let edge=pow(1.-abs(dot(face,dir)),3.);
        let cyan=vec3f(.11,.329,.468)*edge*(.318+frost);
        return pack(bloom+cyan,facet,select(.239+.126*frost,.14,crystal),4.,ao);
    }
    if(mat==173u){
        let stone=textureSampleBias(stones,filtered,uv,28,-.471).rgb;
        let chisel=textureSampleBias(relief,filtered,uv,28,-.38).rgb;
        let salts=textureSample(relief,linearRepeat,p.xz*.414,13).rgb;
        let glass=textureSample(relief,linearRepeat,p.xz*.31,27).rgb;
        let patina=textureSample(noises,linearRepeat,p.xz*.032);
        let ice=smoothstep(.216,.689,.51*glass.b+.527*patina.g);
        let brass=smoothstep(.261,.572,chisel.b)*(1.-smoothstep(.728,.981,chisel.b));
        let runes=smoothstep(.83,.99,chisel.b);
        let depth=mix(.164,.493,ice);
        let frost=mix(salts,glass,.731*ice);
        let bump=(2.*chisel.xy-1.)*.876+(frost.xy-.5)*.477;
        let face=mapped(n,p,uv,bump,.873);
        let dark=stone*vec3f(.951,1.013,1.043)*(.741+.332*patina.r+.178*salts.b);
        let hue=mix(dark,vec3f(.31,.479,.587),glass.b*ice*.317*(1.-brass));
        let metal=select(0.,4.,brass>.43);
        let awakened=step(2.73,f.oathFlame);
        let relight=awakened*smoothstep(.51,.853,runes);
        let etched=mix(hue,vec3f(.044,.332,.587),relight);
        let kind=select(metal,18.,relight>.281);
        let radius=length(uv);
        let snow=.144+.31*smoothstep(.657,1.07,radius)+.212*patina.b;
        return snowDetails(p,etched,n,face,.167+depth*.41,snow,0.,0.,ao,kind);
    }
    if(mat==172u){
        let which=select(1.,select(2.,3.,p.z< -375.),p.z< -288.);
        let glow=step(which-.51,f.oathFlame);
        let grain=textureSample(noises,linearRepeat,p.xy*4.+p.z*.27);
        let heat=glow*smoothstep(.22,.65,grain.b+.13*sin(f.time*2.+grain.g*9.1)+.57*tone.r);
        let c=mix(tone*(.4+grain.r*.67),vec3f(1.,.313,.028),.43*heat);
        return pack(c,n,.31+.36*grain.b,select(0.,6.,heat>.268),ao);
    }
    if(mat==171u){
        let w=textureSampleBias(decals,filtered,uv,57,-.297).rgb;
        let detail=textureSample(relief,linearRepeat,uv*1.27,27).rgb;
        let light=smoothstep(.001,.634,luma(w));
        let glass=vec3f(.104,.46,.93)*(.37+.971*w.b)+vec3f(.76,.66,.57)*light;
        let facet=mapped(n,p,uv,2.*detail.rg-1.,.574);
        return pack(glass*light*(.866+detail.b*.22),facet,.28,23.,ao);
    }
    if(mat==169u){
        let grain=textureSample(noises,linearRepeat,vec2f(p.x+p.z,.167*p.y)*.681);
        let cracks=textureSample(relief,linearRepeat,vec2f(p.x+p.z,p.y*.147)*1.874,9).rg-.5;
        let ice=normalize(n+vec3f(cracks.x,grain.b-.51,cracks.y)*.521);
        let cloudy=smoothstep(.207,.623,grain.g);
        let tint=mix(vec3f(.079,.138,.191),vec3f(.477,.597,.643),cloudy);
        return pack(tint,ice,.113+.127*cloudy,25.,ao);
    }
    if(mat==168u){
        // The UVs on each water disc are metre offsets from the axis.
        // Reflect the incident light in travelling ripples from each jet.
        let grain=textureSample(relief,linearRepeat,uv*.713+vec2f(.036,-.12)*f.time,15);
        let top=p.y>29.89;
        let r=select(plumeRange.x,plumeRange.y,top);
        var bump=(grain.rg-.5)*.192;
        var foam=0.;
        let width=fwidth(length(uv));
        for(var i=0;i<8;i++){
            let a=(f32(i)+select(.0,.5,top))*PI*.25;
            let centre=vec2f(sin(a),cos(a))*r;
            let w=uv-centre;
            let radius=length(w)+.001;
            let att=exp(-2.41*radius);
            let phase=radius*47.-11.62*f.time+sin(a*31.)+.695*sin(9.3*f.time+a*47.43);
            bump+=w/radius*att*.125*cos(phase)*(1.-smoothstep(.041,.117,width));
            foam+=smoothstep(0.,.121,.161-radius+.093*(grain.b-.66));
        }
        let stone=textureSample(stones,filtered,uv*.399+.047*bump,24);
        let wet=normalize(vec3f(bump.x,1.,bump.y));
        let pool=vec3f(.019,.103,.115)+tone*.45*stone.rgb;
        return pack(pool+foam*vec3f(.416,.441,.421),wet,.117+foam*.179,25.,ao);
    }
    if(mat==166u){
        let heraldry=textureSampleBias(decals,filtered,uv,62,-.417);
        let fabric=textureSample(relief,filtered,uv*vec2f(1.,2.),11);
        let faced=select(n,-n,dot(n,dir)<0.);
        let t=smoothstep(.013,.194,heraldry.r-heraldry.b);
        let silk=mapped(faced,p,uv,2.*fabric.rg-1.,.687);
        return pack(heraldry.rgb*(.824+.347*fabric.b),silk,.679-.201*t,0.,ao);
    }
    if(mat==167u){
        let k=uv*vec2f(2.17,1.71);
        let mot=textureSampleBias(decals,filtered,k,61,-.32);
        let h=textureSample(relief,filtered,uv,9);
        let gold=smoothstep(.016,.286,mot.r-mot.b);
        let steel=tone*vec3f(.21,.337,.493);
        let enamel=mix(steel,vec3f(.914,.577,.182),gold*.739);
        let reliefN=mapped(n,p,uv,2.*h.rg-1.,.616);
        return pack(enamel*(.697+.52*h.z),reliefN,.371-.073*h.z,4.,ao);
    }
    if(mat==165u){
        // Pomegranate damask. Keep the jacquard upright as it folds over
        // the knee, with gold threads between the two tones of blue pile.
        let q=uv*vec2f(4.,-4.71)+vec2f(.5,.314);
        let silk=textureSampleBias(decals,filtered,q,61,-.63).rgb;
        let fibre=textureSample(relief,linearRepeat,uv*vec2f(1.62,2.71),11);
        let gloss=pow(1.-abs(dot(n,dir)),4.);
        let stamp=smoothstep(.046,.257,silk.r-silk.b);
        let thread=mix(silk,tone,.233-.12*stamp);
        let tint=thread*(.831+fibre.z*.361+.026*stamp)+vec3f(.016,.026,.049)*gloss;
        let bump=mapped(n,p,uv,fibre.rg*2.-1.,.728);
        return pack(tint,bump,.671-.267*stamp,0.,ao);
    }
    if(mat>=162u&&mat<=164u){
        let tex=textureSampleBias(decals,filtered,uv,i32(mat)-104,-.36);
        let fibre=textureSample(relief,linearRepeat,uv*vec2f(1.21,1.87),11);
        let faced=select(n,-n,dot(n,dir)<0.);
        let metal=smoothstep(.052,.388,tex.g)*.141;
        return pack(tone*tex.rgb*(.921+.171*fibre.z),mapped(faced,p,uv,fibre.rg*2.-1.,.69),.723-metal,0.,ao);
    }
    if(mat==158u||mat==159u){
        let glass=textureSampleBias(decals,filtered,clamp(uv,vec2f(.002),vec2f(.998)),i32(mat)-102,-.44).rgb;
        let noise=textureSample(relief,linearRepeat,uv*vec2f(2.,5.),9).rg;
        let faced=select(-n,n,dot(dir,n)>0.);
        let rim=smoothstep(.014,.11,luma(glass));
        let pane=mapped(faced,p,uv,noise*2.-1.,.16);
        return pack(tone*glass,pane,.494-.255*rim,23.,ao);
    }
    if(mat==160u||mat==161u){
        let index=i32(mat)-136;
        let marble=textureSample(stones,filtered,uv,index).rgb;
        let veins=textureSample(relief,filtered,uv,index);
        let polish=select(.267,.174,mat==161u);
        let scuff=textureSample(relief,linearRepeat,p.xz*.0831,9).b;
        let grind=clamp(.36*(.8-veins.b)+.097*(scuff-.5),-.041,.315);
        let finish=mapped(n,p,uv,veins.rg*2.-1.,.52);
        return pack(tone*marble,finish,polish+grind,24.,ao);
    }
    if(mat==152u){
        let heraldry=textureSampleBias(decals,filtered,uv,12,-.54);
        if(heraldry.a<.405){discard;}
        let thread=saturate((heraldry.g-.066*heraldry.r)/.437);
        let dye=f.mantle.rgb*f.mantle.rgb;
        let ground=heraldry.r*dye*(.84+.16*thread);
        let color=tone*mix(ground,heraldry.rgb,smoothstep(.017,.86,thread));
        let grain=textureSample(relief,linearRepeat,uv*vec2f(1.,2.),11).rg;
        let faced=select(n,-n,dot(n,dir)<0.);
        return pack(color,mapped(faced,p,uv,grain*2.-1.,.52),.683-.17*thread,0.,ao);
    }
    if(mat>=32u){
        let plant=mat<=43u||mat==97u||(mat>=60u&&mat<=66u)||mat==70u||mat==71u;
        let canopy=mat==32u||mat==33u||mat==38u||mat==39u||(mat>=60u&&mat<=65u)||mat==70u||mat==71u;
        let tex=textureSampleBias(decals,linearRepeat,uv,i32(mat)-32,select(-.42,-.84,canopy));
        let alpha=select(.405,select(.35,.308,canopy),plant);
        if(tex.a<alpha){discard;}
        color*=tex.rgb;
        if(mat==50u||mat==51u){
            let grain=textureSampleBias(noises,linearRepeat,uv*vec2f(.674,.103),-.72);
            let tip=smoothstep(.41,.89,uv.y);
            let sheen=(tex.r-.25)*.19+grain.r*.087;
            let strand=normalize(select(n,-n,dot(n,dir)<0.)+.13*vec3f(grain.r-.5,0.,grain.g-.5));
            return pack(tone*(.453+1.126*tex.rgb+sheen),strand,.52+sheen,11.,ao*(.713+.287*tip));
        }
        if(mat==97u){
            // Alternating scarlet and green patches use the same vein
            // structure. A thin wet coat catches a highlight on the ridge.
            let green=color*(.873+.328*uv.y);
            let red=tone.r>tone.g*1.448;
            let orange=tone*tex.g*vec3f(2.37,.633,.25);
            let wet=f.wet*uncovered(p+n*.192);
            let color0=select(green,orange,red)*(.9+.231*uv.x);
            let ridge=normalize(n+.096*vec3f(tex.r*2.-.483,tex.g,.173-tex.b));
            return pack(color0*(1.-wet*.187),ridge,.583-wet*.319,1.,ao);
        }
        if(plant){
            kind=1.;
            let branches=mat==32u||mat==33u||mat==60u||mat==61u||mat==70u||mat==71u;
            let bend=select(.13,.28,branches);
            let leafDirection=vec3f(tex.r-tex.g,tex.g-.192,tex.b-tex.r);
            let variation=vec3f(sin(tex.g*82.3),cos(tex.r*86.24),sin(tex.b*131.));
            n=normalize(mix(n,vec3f(0.,1.,0.),.16)+variation*bend+leafDirection*.36);
        }else if(mat==46u||mat==47u){kind=5.;}
        else if(mat!=54u){
            if(dot(n,dir)<0.){n=-n;}
            let thread=textureSample(relief,linearRepeat,uv*vec2f(1.,2.),11).rg;
            n=mapped(n,p,uv,thread*2.-1.,.52);
            rough=.68;
        }
        return pack(color,n,rough,kind,ao);
    }
    if(mat==20u||mat==21u){
        return pack(color,n,.16,select(5.,6.,mat==21u),ao);
    }
    if(mat==19u){return pack(color,n,.092,7.,ao);}
    if(mat==16u){return pack(color,n,.68,0.,ao);}
    var texID=mat;
    if(mat==18u||mat==30u||mat==28u||mat==31u){texID=9u;}
    if(mat>=25u&&mat<=27u){texID=11u;}
    if(mat==29u){texID=10u;}
    if(mat==25u){
        let pore=textureSample(noises,linearRepeat,uv*.91).rg;
        let soft=textureSample(noises,linearRepeat,uv*.27).b;
        let pigment=mix(vec3f(.963,.82,.77),vec3f(1.,.985,.949),soft*.64+pore.r*.358);
        n=mapped(n,p,uv,(pore-.5)*.08,.39);
        return pack(tone*pigment,n,.524+pore.y*.121,8.,ao);
    }
    if(mat==27u){
        let hair=textureSample(stones,filtered,uv.yx*vec2f(.93,4.7),14).rgb;
        let noise=textureSample(noises,linearRepeat,uv*.79).rb;
        let grain=hair.r*.45+noise.x*.085+.706;
        return pack(tone*grain,n,.473+.16*noise.y,10.,ao);
    }
    let tex=textureSample(stones,filtered,uv,i32(texID)).rgb;
    let h=textureSample(relief,filtered,uv,i32(texID)).rgb;
    color*=tex;
    let wash=textureSample(noises,linearRepeat,p.xz*.033+p.yy*vec2f(.024,.06)).rgb;
    var scale=.82;
    if(texID==9u||texID==12u){
        kind=4.;
        rough=select(.407,.56,mat==12u)+(.5-h.z)*.25;
        if(mat==18u){rough=.318+(.5-h.z)*.19;}
        if(mat==30u){rough=.21+(.5-h.z)*.23;}
        if(mat==28u){rough=.41+(.5-h.z)*.2;}
        if(mat==31u){rough=.13;kind=7.;}
        if(mat==9u||mat==30u||mat==28u){
            let brushing=textureSample(relief,linearRepeat,uv*vec2f(1.864,1.017),9).z;
            let tarnish=smoothstep(.311,.721,1.-h.z*.71-brushing*.29);
            let wear=smoothstep(.517,.881,1.-h.z);
            let satin=.284+.284*tarnish+.059*(1.-brushing);
            rough=select(satin,.181+.116*tarnish,mat==30u);
            color*=mix(vec3f(1.013,1.032,1.049),vec3f(.804,.737,.636),wear*.864);
        }
        scale=select(.854,1.,texID==12u);
    }else if(mat==25u){
        kind=8.;
        scale=.23;
        rough=.52;
    }else if(mat==29u||mat==26u){
        scale=.18;
        rough=.32;
    }else if(mat==10u){
        rough=.56;
    }else if(mat==27u){
        scale=.65;
        rough=.61;
    }else if(mat!=11u){
        color*=.82+.34*wash.y;
        if(mat==4u||mat==5u||mat==2u){
            color*=.84+.3*smoothstep(.22,.74,wash.r);
            let lichen=smoothstep(.63,.88,wash.g*.73+wash.z*.48-h.z*.32);
            color=mix(color,color*vec3f(.49,.62,.32),lichen*.75);
        }
    }
    let wet=f.wet*mix(.109,1.,uncovered(p))*clamp(n.y+.15,.12,1.)*(.63+.65*wash.z);
    color*=1.-wet*select(.19,.09,kind==4.);
    rough=mix(rough,.19,max(0.,wet)*select(.64,.317,kind==4.));
    n=mapped(n,p,uv,h.xy*2.-1.,scale);
    return pack(color,n,rough,kind,ao);
}
