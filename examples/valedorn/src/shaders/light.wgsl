@group(1) @binding(7) var occTex:texture_2d<f32>;
@group(1) @binding(8) var prevColor:texture_2d<f32>;
@group(1) @binding(10) var puddleTex:texture_2d<f32>;
@group(1) @binding(11) var environment:texture_cube<f32>;
fn localImage(p:vec3f,r:vec3f,rough:f32,sky:vec3f)->vec3f{
    let baseline=p-f.capture;
    let dist=length(baseline);
    let blend=f.localWeight*(1.-smoothstep(2.71,11.7,dist));
    if(blend<.01){return sky;}
    // Estimate the point on the reflector's ray from the probe's first
    // depth sample. Reject severe disocclusions as the two origins diverge.
    let front=textureSampleLevel(environment,linearEdge,r,0.);
    let t=max(.1,front.a-dot(baseline,r));
    let local=normalize(baseline+r*t);
    let allowed=smoothstep(.14,1.216*dist+.193,front.a);
    let direction=normalize(mix(r,local,allowed));
    let mip=clamp(log2(92.*rough*rough),1.,5.);
    let hit=textureSampleLevel(environment,linearEdge,direction,mip);
    return mix(sky,hit.rgb+sky*(1.-hit.a),blend);
}
fn twilight()->f32 {
    return (1.-smoothstep(.183,.439,f.sun.y))*smoothstep(.155,.54,f.day);
}
fn skyAt(v:vec3f)->vec4f {
    let uv=vec2f(atan2(v.x,-v.z)/TAU+.5,clamp(asin(clamp(v.y,0.,1.))/(PI*.5),.002,.998));
    let fog=textureSampleLevel(skyTex,linearRepeat,uv,0.);
    let mu=saturate(dot(v,f.sun));
    let y=max(.0,v.y);
    let horizon=exp(-y*5.27);
    let dusk=twilight();
    let night=1.-smoothstep(.114,.476,f.day);
    let ember=mix(vec3f(1.,.837,.608),vec3f(1.,.427,.148),dusk);
    let dayBlue=mix(vec3f(.032,.134,.339),vec3f(.038,.066,.167),dusk);
    let top=mix(dayBlue,vec3f(.055,.099,.167),f.storm)*f.day;
    let pale=mix(vec3f(.997,.927,.824),vec3f(1.414,.543,.236),dusk);
    let light=mix(pale,vec3f(.361,.449,.499),f.storm)*f.day;
    let band=exp(-square((y-.056)*6.56))*dusk;
    let halo=ember*(pow(mu,5.)*.292+pow(mu,49.)*1.047)*f.day*(1.-f.storm*.967);
    let blue=vec3f(.005,.009,.022)*(1.-f.day)+mix(top,light,horizon)+halo+
       band*vec3f(.386,.104,.031)*(.33+.67*mu);
    let clear=mix(blue,light+halo,fog.z*.84);
    let amb=mix(vec3f(.317,.388,.52),vec3f(.244,.174,.268),dusk);
    let scatter=((amb*f.day+.007)*(1.-f.storm*.635))*fog.y;
    let forward=.863+pow(mu,10.)*.967+pow(mu,73.)*.834;
    let cloud=fog.x*ember*forward*f.day*1.473*(1.-f.storm*.894)+scatter;
    let fade=smoothstep(.016,.159,y);
    let color=mix(clear,clear*fog.w+cloud,fade);
    return vec4f(color*mix(vec3f(1.),vec3f(.47,.687,1.),night),mix(1.,fog.w,fade));
}
fn skyView(v:vec3f,p:vec2f)->vec3f {
    let samp=skyAt(v);
    let c=saturate(dot(v,f.sun));
    let night=1.-smoothstep(.118,.421,f.day);
    let ember=mix(vec3f(1.,.823,.526),vec3f(1.,.541,.149),twilight());
    let sun=ember*(12.*pow(c,1861.)+47.*smoothstep(.999912,.999961,c)+1.47*pow(c,130.))*f.day*(1.-night)*(1.-f.storm)*samp.w;
    var points=vec3f(0.);
    if(night>.01){
        let pos=v*477.;
        let star=hash(floor(pos.xy)+floor(pos.z)*17.);
        let falloff=saturate((v.y-.041)*2.8)*night;
        let stars=vec3f(.923,.961,1.)*smoothstep(.9983,.999,star)*falloff*.967;
        let lunar=textureSampleLevel(noises,linearRepeat,v.xy*17.,0.).g;
        let disc=smoothstep(.999613,.999671,c)*(.47+1.38*lunar);
        let moonlight=vec3f(.601,.744,.849)*(disc+pow(c,1358.)*.163+pow(c,94.)*.065)*night;
        points=(stars+moonlight)*samp.w;
    }
    var sheet=vec3f(0.);
    if(f.flash>.002){
        let point=normalize(f.bolt+vec3f(0.,139.,0.)-f.eye);
        let glow=pow(saturate(dot(v,point)),12.)+pow(saturate(dot(v,point)),132.);
        sheet=vec3f(.467,.643,.983)*f.flash*(.133+glow*.858)*mix(.63,1.,samp.w);
    }
    return samp.rgb+sun+points+sheet;
}
// Low mountain cloud forms in the saddle above the treeline. March only
// through that altitude band and stop on the nearest face of the valley.
@group(2) @binding(0) var highMist:texture_3d<f32>;
fn hillCloud(color:vec3f,v:vec3f,d:f32,pixel:vec2f)->vec3f{
    if(d<=272.||v.y>.792||f.storm>.918){return color;}
    let cy=f.eye.y;
    let lo=44.-cy;
    let hi=292.-cy;
    let inv=1./select(v.y,.0001,abs(v.y)<.0001);
    let start=max(258.,min(lo*inv,hi*inv));
    let end=min(min(2210.,d),max(lo*inv,hi*inv));
    if(end<=start){return color;}
    let steps=select(8,15,f.quality>.81);
    let delta=(end-start)/f32(steps);
    let drift=vec3f(-2.87,0.,.83)*f.time;
    let jitter=hash(pixel+floor(f.tick*1.24));
    var path=0.;
    for(var i=0;i<steps;i++){
        let at=f.eye+v*(start+(f32(i)+jitter)*delta);
        let dist=length(at.xz);
        let foot=smoothstep(345.,753.,dist)*(1.-smoothstep(1480.,2140.,dist));
        let point=(at+drift)*vec3f(.000716,.00277,.000768);
        let bank=textureSampleLevel(highMist,linearRepeat,point,0.);
        let level=at.y-(bank.y-.47)*71.-dist*.048;
        let height=smoothstep(7.,77.,level)*(1.-smoothstep(95.,176.,level));
        let bluster=textureSampleLevel(highMist,linearRepeat,point*2.393+bank.yxz*.16,0.);
        let shape=dot(bank,vec4f(.662,.119,.128,.091))+.21*(bluster.r-.5)+.086*(bluster.g-.5);
        path+=foot*height*smoothstep(.512,.723,shape+.041*f.storm);
    }
    let depth=path*delta*(.00146+.00124*f.storm);
    let angle=saturate(dot(f.sun,v));
    let vapor=vec3f(.294,.423,.56)*f.day+vec3f(.002,.004,.014);
    let light=mix(vec3f(.849,.773,.586),vec3f(1.193,.506,.241),twilight());
    let beam=(.074+.56*pow(angle,4.87))*(1.-f.storm);
    let scatter=(light*beam*f.day+vapor)*(.92-.357*f.storm);
    let opacity=(1.-exp(-depth))*(1.-smoothstep(.628,.913,f.storm));
    return mix(color,scatter,opacity);
}
fn haze(p:vec3f,d:f32,v:vec3f,fog:vec2f)->vec4f {
    let mu=max(0.,dot(v,f.sun));
    let warm=twilight();
    let overcast=smoothstep(.159,.793,f.storm);
    let thickness=max(.0,d-1.88);
    let near=min(thickness,168.);
    let far=thickness-near;
    let alt=max(0.,p.y*.5+f.eye.y*.5-4.);
    let density=near*fog.y*.00791;
    let distant=thickness*(.000159+f.rain*.000239)+
        far*(.000446+.00278*overcast+f.rain*.00167)*exp(-alt*.024);
    let trans=exp(-density-distant);
    let warmHaze=mix(vec3f(.779,.692,.56),vec3f(1.098,.386,.169),warm);
    let air=mix(vec3f(.235,.39,.591),warmHaze,saturate(pow(mu,3.)+.167*warm));
    var tint=mix(air,vec3f(.269,.324,.393),.94*overcast)*f.day+vec3f(.014,.021,.037);
    if(d>268.&&f.storm>.265){
        let stormSky=skyAt(v).rgb;
        tint=mix(tint,stormSky*.919,.92*f.storm*smoothstep(268.,913.,d));
    }
    // Forward scattering in the illuminated part of the column.
    let phase=.108*pow(1.245-.938*mu,-1.69);
    let lit=fog.x/max(.003,fog.y);
    let energy=mix(vec3f(1.,.724,.41),vec3f(1.183,.473,.174),warm);
    let sun=energy*(phase+.091)*f.day*(1.-f.storm*.984);
    let beams=sun*(1.-exp(-density*1.86))*(lit*.93+.07);
    let ambient=tint*(.617+.331*lit)+vec3f(.084,.127,.18)*f.flash;
    return vec4f(ambient*(1.-trans)+beams,trans);
}
// Unpolarised Fresnel response for a ray entering liquid water from air.
fn liquidFresnel(c:f32)->f32 {
    let index=1.333;
    let transmitted=sqrt(max(0.,1.-(1.-c*c)/(index*index)));
    let perpendicular=square((c-index*transmitted)/(c+index*transmitted));
    let parallel=square((transmitted-index*c)/(transmitted+index*c));
    return .5*(perpendicular+parallel);
}
fn pavedMirror(p:vec3f,r:vec3f,d:f32,rough:f32,base:vec3f)->vec3f{
    let origin=f.squareVP*vec4f(p,1.);
    let start=project(origin);
    let depth=textureSampleLevel(puddleTex,linearEdge,start,0.).a;
    let path=select(49.,max(.026,depth-d),depth>.005);
    let sampleQ=origin+(f.squareVP*vec4f(r,0.))*path;
    let uv=project(sampleQ);
    let hit=textureSampleLevel(puddleTex,linearEdge,uv,0.);
    let spread=f.pixel*min(9.,rough*rough*79.)*smoothstep(.02,2.1,path);
    let h=textureSampleLevel(puddleTex,linearEdge,uv+spread,0.)+
      textureSampleLevel(puddleTex,linearEdge,uv-spread,0.)+
      textureSampleLevel(puddleTex,linearEdge,uv+vec2f(spread.x,-spread.y),0.)+
      textureSampleLevel(puddleTex,linearEdge,uv+vec2f(-spread.x,spread.y),0.);
    let radiance=mix(hit,h*.25,.531);
    let weight=(1.-smoothstep(.417,.497,max(abs(uv.x-.5),abs(uv.y-.5))))*
        smoothstep(.0,.754*d,radiance.a)*smoothstep(.007,.16,sampleQ.w);
    let edge=1.-smoothstep(.003,.027,abs(p.y-f.puddles));
    return mix(base,radiance.rgb,weight*edge);
}
fn fresnelSchlick(f0:vec3f,m:f32)->vec3f{return f0+(1.-f0)*fifth(1.-m);}
fn specular(n:vec3f,l:vec3f,v:vec3f,f0:vec3f,rough:f32)->vec3f {
    let h=normalize(l+v);
    let NoH=saturate(dot(n,h));
    let NoL=saturate(dot(n,l));
    let NoV=saturate(dot(n,v));
    let VoH=saturate(dot(v,h));
    let a2=square(max(.012,rough*rough));
    let dg=a2/(PI*square(NoH*NoH*(a2-1.)+1.));
    let vis=.5/max(.00001,NoL*sqrt(NoV*NoV*(1.-a2)+a2)+NoV*sqrt(NoL*NoL*(1.-a2)+a2));
    return fresnelSchlick(f0,VoH)*(dg*vis*NoL);
}
fn reflection(p:vec3f,r:vec3f,d:f32,rough:f32,rand:f32,base:vec3f)->vec3f{
    if(f.history<.1||d>140.||rough>.45){return base;}
    let rayLen=min(97.,max(4.5,d*.84));
    var t=.078+d*.008;
    var last=t*.7;
    var col=base;
    let delta=f.vp*vec4f(r,0.);
    let start=f.vp*vec4f(p,1.);
    let spread=1.27+rough*.2;
    t*=1.+rand*.32;
    for(var i=0;i<18;i++){
        let a=start+delta*t;
        let uv=project(a);
        if(!inside(uv,.003)||t>rayLen||a.w<=0.){break;}
        let surf=depth(uv);
        let gap=(surf*a.w-a.z)*a.w/.08;
        if(gap>.012&&gap<t*.48+.16){
            var hi=t;
            var lo=last;
            for(var j=0;j<4;j++){
                let b=(hi+lo)*.5;
                let q=start+delta*b;
                let z=depth(project(q));
                if(z>q.z/q.w){hi=b;}else{lo=b;}
            }
            let w=p+r*hi;
            let prev=f.prev*vec4f(w,1.);
            let ru=project(prev);
            let weight=1.-smoothstep(.36,.50,max(abs(ru.x-.5),abs(ru.y-.5)));
            let hit=textureSampleLevel(prevColor,linearEdge,ru,0.);
            let error=abs(hit.a-prev.z/prev.w)/max(.000001,hit.a);
            let valid=weight*(1.-smoothstep(.027,.343,error));
            col=mix(base,min(hit.rgb,vec3f(3.512)),valid*(1.-smoothstep(.187,.482,rough))*.981);
            break;
        }
        last=t;
        t=t*spread+.066;
    }
    return col;
}
// Two shifted longitudinal lobes approximate reflection from the outer
// sheath and the tint carried by light returning through the fibre.
fn strandLight(t:vec3f,n:vec3f,l:vec3f,v:vec3f,rough:f32,c:vec3f)->vec3f {
    let h=normalize(l+v);
    let facing=dot(n,l);
    let roll=sqrt(saturate(1.-square(dot(t,l))));
    let longHair=rough>.636;
    let width=select(rough,.454+(rough-.78)*.64,longHair);
    let glint=exp(-square(dot(t+n*.093,h))*(184.-width*214.));
    let tint=exp(-square(dot(t-n*.172,h))*(83.-width*97.));
    let spec=vec3f(.048,.049,.054)*glint+sqrt(c)*(.12*tint);
    let dye=select(.36+.617*sqrt(saturate(luma(c)*4.3)),1.,longHair);
    return spec*dye*roll*smoothstep(-.24,.57,facing)*select(1.,.327,longHair);
}
fn footShade(p:vec3f,at:vec3f,r:vec2f)->f32{
    let dz=(p.xz-at.xz)/r;
    return exp(-dot(dz,dz))*saturate(1.-abs(p.y-at.y)*2.3);
}
@fragment fn resolve(s:Screen)->@location(0) vec4f {
    let at=vec2i(s.p.xy);
    let z=textureLoad(depthTex,at,0);
    let p=unproject(s.uv,z);
    let d=distance(f.eye,p);
    let v=(f.eye-p)/d;
    let visData=textureSampleLevel(occTex,linearEdge,s.uv,0.);
    if(z<=0.){
        return vec4f(hillCloud(skyView(-v,s.p.xy),-v,6600.,s.p.xy),1.);
    }
    let dye=textureLoad(dyeTex,at,0);
    let m=textureLoad(formTex,at,0);
    let code=round(m.z*255.);
    let groom=code>=32.;
    let kind=select(code,10.,groom);
    let n=decode(m.xy);
    let base=dye.rgb*dye.rgb;
    let metal=kind==4.;
    let leaves=kind==1.;
    let water=kind==3.;
    let f0=select(vec3f(select(.039,.02037,water||kind==25.||(kind==14.&&dye.w<.259))),base,metal);
    let rough=select(select(clamp(dye.w,.073,1.),.137,kind==15.),.931,kind==20.);
    let noV=saturate(dot(n,v));
    let r=reflect(-v,n);
    let albedo=select(base,vec3f(0.),metal||kind==21.);
    var occlusion=visData.r*m.w;
    let oc=mix(occlusion,sqrt(occlusion),select(.15,.38,leaves));
    let dir=f.sun;
    let noL=dot(n,dir);
    let direct=select(saturate(noL),.186+.716*abs(noL),leaves);
    var ambient=ambientLight(p,n)*oc;
    if(f.sills>.5&&d<42.&&kind!=21.&&p.y<34.){ambient+=spill(p,n)*oc*(1.-smoothstep(30.,42.,d));}
    let visibility=select(softSun(p,n,d,s.p.xy)*visData.g,saturate(2.*dye.w-1.),kind==20.);
    let shade=mix(.55,1.,cloudShade(p))*(1.-.341*f.storm);
    var radiance=f.direct*visibility*shade;
    let room=p-nave;
    if(insideGallery(room)){
        radiance*=transmission(room,.117);
        let glancing=abs(n.z)*.717+abs(n.x)*.491+.279;
        ambient+=oc*glancing*vec3f(.076,.097,.156)*(.141+.86*f.day);
    }
    let diffuse=(ambient+(radiance*(direct/PI))*(.76+.24*oc))*albedo;
    // Thin foliage transmits warm light. Its subpixel leaf directions
    // break up the coherent specular lobe of a smooth solid surface.
    let trans=pow(saturate(dot(-v,dir)),5.);
    let through=select(vec3f(0.),base*vec3f(1.118,1.092,.52)*radiance*trans*.224*oc,leaves);
    let hardness=mix(.113,.157,smoothstep(1.,34.,d));
    let sunSpec=specular(n,dir,v,f0,max(hardness,rough))*radiance;
    var env=mix(vec3f(.086,.082,.059)*f.day+.014,f.sky*1.3,smoothstep(-.24,.45,r.y));
    if((rough<.44||metal)&&!leaves){
        var cloud=skyAt(r).rgb;
        if(metal&&d<16.){
            let radius=rough*rough*1.14;
            cloud=cloud*.25+.1875*(skyAt(normalize(r+vec3f(radius,0.,0.))).rgb+skyAt(normalize(r-vec3f(radius,0.,0.))).rgb+
                skyAt(normalize(r+vec3f(0.,radius,0.))).rgb+skyAt(normalize(r-vec3f(0.,radius,0.))).rgb);
            cloud=mix(cloud,vec3f(luma(cloud)),.26);
        }
        env=mix(env,cloud,smoothstep(-.15,.135,r.y)*(1.-smoothstep(.19,.78,rough)));
        let sparkle=pow(saturate(dot(r,dir)),max(5.,33.-rough*29.));
        env+=sparkle*f.direct*(.024+visibility*.101);
        if(!metal&&!water){env*=mix(.451,1.,saturate(.45*visibility+.67*oc));}
        if(metal||rough<.34){env=localImage(p,r,rough,env);}
        if(f.puddles>.5&&(kind==14.||kind==24.)&&abs(p.y-f.puddles)<.027&&d<65.&&rough<.293){
            env=pavedMirror(p,r,d,rough,env);
        }else if(f.quality>.4){env=reflection(p+n*.017,r,d,rough,hash(s.p.xy+f.tick),env);}
    }
    let specOcc=saturate(oc+.14+noV*.3);
    let coat=(f0+(max(vec3f(1.-rough),f0)-f0)*fifth(1.-noV))*specOcc;
    let fresnel=env*coat*(1.-.693*rough);
    let maxHighlight=select(7.84,16.96,metal);
    let glossy=fresnel+min(vec3f(maxHighlight),sunSpec);
    var lit=diffuse+through+glossy;
    if(metal){
        // Energy carried back out by several bounces between the tiny
        // facets on abraded metal. Keep a soft lobe below the sharp image.
        let hemi=mix(ambient,vec3f(luma(ambient)),.13);
        let fill=hemi*base*rough*(.667+.37*rough);
        lit=glossy*(1.-.217*rough)+fill;
    }
    if(leaves){
        let leafSparkle=f0*pow(max(.0,dot(n,normalize(dir+v))),17.)*.136;
        lit=(diffuse+through)*(.779+.213*oc)+leafSparkle*visibility+fresnel*.081;
    }
    if(kind==26.){
        // Tinted scatter from light that has crossed the crystals. Stationary,
        // sparse facets sparkle only for a narrow range of view directions.
        let back=saturate(dot(-v,dir));
        let forwardScatter=pow(back,5.)*(.086+.157*direct);
        let throughIce=radiance*(.029+forwardScatter)*vec3f(.346,.448,.633);
        lit+=albedo*(ambient*.084+throughIce);
        if(d<17.&&visibility>.173){
            let cell=floor(p.xz*192.+p.y*118.);
            let powder=hash(cell);
            let glint=hash(cell+33.)*2.-1.;
            let incidence=dot(normalize(v+dir),normalize(n+vec3f(.27*glint,.143,.167*glint)));
            let bright=smoothstep(.977,1.,powder)*smoothstep(.81,1.,incidence);
            lit+=bright*bright*(1.-smoothstep(1.4,13.,d))*radiance*1.38;
        }
    }
    if(kind==9.||kind==20.){
        let distant=smoothstep(63.,147.,d);
        let dry=diffuse+fresnel*.106+min(sunSpec,vec3f(.117))*.068;
        lit=mix(lit,dry,distant);
    }
    if(kind==15.){
        let sclera=albedo*(ambient*1.271+vec3f(.037,.031,.022)*(.39+.61*f.day)+max(.0,noL+.18)/1.18*radiance/PI);
        let cornea=env*mix(.021,.59,fifth(1.-noV))*.615*oc;
        let reflectionLight=.43+1.286*f.day+.412*select(0.,1.,f.focus>0.);
        let catchlight=mix(vec3f(1.,.723,.456),vec3f(.829,.941,1.),f.day)*reflectionLight*dye.w;
        lit=sclera+cornea+min(sunSpec,vec3f(1.6))+catchlight;
    }
    if(kind==14.){
        let pool=1.-smoothstep(.118,.319,rough);
        let waterF=liquidFresnel(noV);
        let film=mix(diffuse,env,waterF)+min(vec3f(maxHighlight),sunSpec);
        lit=mix(lit,film,pool);
    }
    if(kind==13.){lit=diffuse+fresnel*.69+min(sunSpec,vec3f(.321))*.43;}
    if(kind==12.){lit=diffuse+fresnel*.16+min(sunSpec,vec3f(.114))*.117+through*.17;}
    var thread=vec3f(0.);
    if(groom){
        let phase=((code-32.)/223.-.5)*TAU;
        let x=fibreBasis(n);
        thread=x*cos(phase)+cross(n,x)*sin(phase);
        let high=strandLight(thread,n,dir,v,rough,base);
        let wrap=.173+.827*max(0.,noL);
        let satin=strandLight(thread,n,normalize(vec3f(-.408,.819,-.104)+.69*v),v,rough,base);
        let reflection=env*(.021+.043*square(1.-noV))*sqrt(base);
        let surface=radiance*(high+base*wrap/PI)+satin*ambient*1.095;
        lit=ambient*base*1.13+(surface+reflection)*(.251+.749*oc);
        lit+=sqrt(base)*pow(saturate(dot(dir,-v)),4.)*visibility*f.direct*.058*oc;
    }else if(kind==10.||kind==16.){
        let nap=mix(.48,1.,1.-abs(dot(v,n)));
        let sheen=pow(saturate(1.-noV),3.);
        let glints=base*env*(.043+.201*sheen)*oc;
        let coat=kind==16.;
        let shine=min(sunSpec,vec3f(.71))*select(.367,.629,coat);
        lit=diffuse+glints+shine+fresnel*select(.19,.44,coat);
        lit+=base*pow(saturate(dot(dir,-v)),3.)*nap*visibility*f.direct*select(.141,.062,coat);
    }
    if(kind==11.){
        let sheen=pow(1.-noV,3.)*.077+.027;
        lit=diffuse+env*f0*sheen+min(sunSpec,vec3f(.176))*.29;
    }
    if(kind==8.){
        let wrapped=max(vec3f(0.),(noL+vec3f(.32,.175,.104))/vec3f(1.32,1.175,1.104));
        // The visible upper hemisphere supplies a broad diffuse key.
        // A second, tighter lobe picks up the oily layer over the dermis.
        let source=normalize(vec3f(-.692,.734,.629));
        let top=saturate(dot(n,source)*.786+.264);
        let soft=ambient*(.612+.664*top);
        let skinLight=albedo*(soft+wrapped*(radiance/PI))*(.914+.086*oc);
        let skySpec=specular(n,source,v,vec3f(.027),max(.367,rough))*ambient;
        let scatter=vec3f(.073,.037,.023)*base*f.direct*pow(saturate(dot(-v,dir)),3.)*oc;
        lit=skinLight+fresnel*.449+min(sunSpec,vec3f(.836))*.611+scatter+skySpec*3.26;
    }
    if(f.focus>0.&&distance(p,f.subject)<1.56){
        let fill=normalize(vec3f(.28,.61,.69)+v*.47);
        let bounce=vec3f(1.,.704,.461)*max(0.,dot(n,fill))*.212;
        let key=vec3f(.658,.756,1.)*max(0.,dot(n,normalize(vec3f(-.81,.273,.131)+v*.37)))*.257;
        let rim=vec3f(1.,.657,.329)*pow(1.-noV,3.)*.726;
        let scatter=(1.-smoothstep(.24,1.56,distance(p,f.subject)))*(.516+.484*f.day);
        lit+=((bounce+key)*albedo+rim*base*.581)*scatter*oc;
        if(groom){lit+=scatter*.46*strandLight(thread,n,fill,v,rough,base)*oc;}
        if(kind==8.){
            let turn=normalize(v+vec3f(-.84,.58,-.193));
            let beauty=min(vec3f(.138),specular(n,turn,v,vec3f(.027),max(rough,.379)));
            lit+=scatter*oc*(beauty*.891+albedo*vec3f(.041,.027,.022)+base*max(0.,dot(n,turn))*.087);
        }
    }
    if(kind==17.){
        // Light exiting the far face of the wing is strongly red-shifted.
        let absorb=vec3f(.806,.422,.184);
        let scatter=(-min(noL,0.)*.734+.052)*(.482+.394*trans);
        let beam=f.direct*mix(.72,1.,visibility)*shade;
        lit+=base*absorb*oc*(beam*scatter+ambient*.213);
    }
    if(kind==19.){
        let source=normalize(dir*.51+vec3f(-.619,.734,.236));
        let fleck=pow(max(0.,dot(source,r)),234.)*.911;
        lit+=base*1.453+vec3f(.914,.797,.676)*fleck;
    }
    if(kind==22.){
        let fibre=max(0.,-noL)*.181*(.41+.59*visibility);
        let transmit=base*mix(f.sky*1.141+vec3f(.031,.017,.009),f.direct/PI,.76)*fibre;
        lit=diffuse+transmit+base*f.sky*.146+min(sunSpec,vec3f(.059))*.119;
    }
    if(kind==21.){
        // The chamber is lit in its own space. Energy reflected by the
        // outside of the glass is removed from the transmitted radiance.
        lit=base*(1.-coat)+glossy;
    }
    if(kind==23.){
        let incoming=dot(n,normalize(nave+vec3f(0.,9.,0.)-p))>0.;
        let rim=pow(1.-abs(noV),4.);
        let energy=select(1.82-.94*f.day,.682+4.44*f.day,incoming);
        lit=base*energy*(1.-.533*rim)+glossy;
    }
    if(kind==18.){lit+=base*(3.7+sin(f.time*7.3)*.462);}
    if(kind==5.){lit+=base*(2.3-1.64*f.day);}
    if(kind==6.){lit+=base*(5.7+.92*sin(f.time*13.+p.x*19.));}
    if(d<49.&&f.lights>0.){
        let tile=lampTile(p);
        var activeLamps=u32(lanterns[tile.x][tile.y]);
        while(activeLamps!=0u){
            let i=i32(firstTrailingBit(activeLamps));
            activeLamps&=activeLamps-1u;
            let l=lanterns[i*2];
            let dist=l.xyz-p;
            let d2=dot(dist,dist);
            if(d2>=l.w){continue;}
            let delta=dist*inverseSqrt(d2+.00001);
            let power=lanterns[i*2+1];
            var occlusion=lampVisibility(power.w,-dist,d2,l.w,n);
            if(d2>.044&&occlusion>.22&&d<24.&&f.quality>.89){
                occlusion*=movingShadow(p,dist,d2,i);
            }
            let beam=power.rgb*occlusion*square(1.-d2/l.w)/(.28+d2);
            if(groom){
                lit+=beam*(strandLight(thread,n,delta,v,rough,base)+base*(.111+.889*saturate(dot(n,delta)))/PI)*oc;
                continue;
            }
            let fiber=kind==10.||kind==11.||kind==12.;
            let spec=specular(n,delta,v,f0,max(.31,rough));
            lit+=beam*(albedo*(saturate(dot(n,delta))+.08)/PI+
                select(min(vec3f(1.9),spec),min(vec3f(.007),spec*.126),fiber))*oc;
        }
    }
    if(f.flame.w>.01&&(kind==1.||kind==13.||kind==9.||kind==14.)){
        let q=p.xz-f.cinders.xy;
        let a=dot(q,f.cinders.zw);
        let r=abs(dot(q,vec2f(f.cinders.w,-f.cinders.z)));
        if(a>0.&&a<16.&&r<4.093){
            let grain=textureSampleLevel(noises,linearRepeat,p.xz*.118,1.).rg;
            let burn=smoothstep(.297,.936,saturate(1.-r/(.82+a*.171))+grain.g-.346);
            let line=smoothstep(.839,3.171,a)*(1.-smoothstep(12.,15.,a));
            lit*=mix(vec3f(1.),vec3f(.233,.127,.113),f.flame.w*burn*line);
        }
    }
    if(f.flash>.01){
        let strikeDir=f.bolt+vec3f(0.,61.,0.)-p;
        let rim=max(.0,dot(n,normalize(strikeDir)));
        let cold=vec3f(.518,.761,1.)*f.flash*3.28/(1.+.000041*dot(strikeDir,strikeDir));
        lit+=cold*(rim*albedo+min(vec3f(.63),specular(n,normalize(strikeDir),v,f0,rough)))*oc;
    }
    lit+=galleryDust(-v,d,s.p.xy);
    let mist=haze(p,d,-v,visData.ba);
    let remote=hillCloud(lit,-v,d,s.p.xy);
    return vec4f(remote*mist.w+mist.rgb,1.);
}
