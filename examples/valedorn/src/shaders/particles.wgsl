// World-space ribbons, embers and a camera-centred rain volume.
struct Particle {
    core: vec4f,
    axis: vec4f,
    stem: vec4f,
    color: vec4f
}
@group(1) @binding(0) var<storage,read> particles:array<Particle>;
@group(1) @binding(1) var heights:texture_2d<u32>;
struct Point {
    @builtin(position) clip:vec4f,
    @location(0) coord:vec2f,
    @location(1) tint:vec4f,
    @location(2) @interpolate(flat) seed:f32,
    @location(3) @interpolate(flat) style:u32,
    @location(4) @interpolate(flat) phase:f32
}
fn randomBit(input:u32)->f32{
    var x=input*747796405u+2891336453u;
    x=((x>>((x>>28u)+4u))^x)*277803737u;
    return f32((x>>22u)^x)/4294967295.;
}
fn repeatBox(v:vec3f,size:vec3f)->vec3f{
    return (fract((v-f.eye)/size+.5)-.5)*size+f.eye;
}
fn groundH(xz:vec2f)->f32{
    let p=clamp(vec2i(round(xz/.75))+768,vec2i(0),vec2i(1536));
    var y=max(0.,f32(textureLoad(heights,p,0).r)/64.-64.);
    if(abs(xz.y+390.)<3.32&&xz.x> -37.&&xz.x< -3.){y=117.028+.781*sin(PI*(xz.x+37.)/34.);}
    if(abs(xz.x)<4.7&&xz.y>38.&&xz.y<78.){y=7.055+.68*sin(PI*(xz.y-38.)/40.);}
    if(abs(xz.x-132.)<2.8&&xz.y>27.&&xz.y<62.){y=4.555+.68*sin(PI*(xz.y-27.)/35.);}
    if(abs(xz.x+325.)<3.&&xz.y>30.&&xz.y<94.){y=8.055+.68*sin(PI*(xz.y-30.)/64.);}
    return max(y,roofHeight(xz));
}
@vertex fn field(@builtin(vertex_index) vertex:u32,@builtin(instance_index) index:u32)->Point{
    let corners=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1));
    let uv=corners[vertex];
    let side=normalize(cross(f.forward,vec3f(0,1,0)));
    let up=cross(side,f.forward);
    var c=vec4f(1.);
    var seed=0.;
    var age=0.;
    var kind=0u;
    var position=vec3f(0.);
    if(index>=4096u) {
        let rnd=vec3f(randomBit(index),randomBit(index+194171u),randomBit(index+29917u));
        let f1=randomBit(index*72341u+1u);
        let f2=randomBit(index+987123u);
        seed=f2;
        if(index>=22528u){
            // Two volumes of snow, both aligned to the world. A close,
            // detailed layer and softer snow well beyond sword range.
            let near=randomBit(index+92274u)>.74;
            let size=select(43.,19.,near);
            let space=vec3f(size,.651*size,size);
            let t=f.time;
            let sway=sin(f2*217.+t*(.76+f1*.661));
            let th=TAU*rnd.x+.23*t;
            let speed=.617+.939*f1;
            let base=vec3f((.67+f1*.391)*t,-t*speed,t*.213);
            let drag=vec3f(sway+.368*cos(th*3.),.083*sin(th*8.),.57*sin(th*4.41+t));
            let p=repeatBox(rnd*space+base+.654*drag+vec3f(2.81*f.windTravel,.087*sway,.434*f.windTravel),space);
            let d=distance(f.eye,p);
            let fade=smoothstep(.261,1.66,d)*(1.-smoothstep(size*.247,size*.492,d))*smoothstep(0.,.079,p.y-groundH(p.xz));
            let radius=.0081+.0121*f2+d*.000931;
            let shift=vec3f(.83+f.storm*2.412,-speed,.227)*.00284;
            position=p+(side*radius*uv.x+up*radius*.917*uv.y+shift*uv.y);
            let warm=.571+.28*cos(sway*3.11+f1*7.)+.182*f1;
            let gleam=mix(vec3f(.231,.341,.487),vec3f(1.171,1.239,1.36),f.day)+.76*f.flash;
            c=vec4f(gleam,fade*warm);
            kind=11u;
        }else if(index<20480u){
            let space=vec3f(34.,24.,34.);
            let shift=vec3f(.133+.072*f.gust,-1.,.038);
            let speed=15.+f1*7.5;
            let rainRun=vec3f(.18124*f.time+.09*f.windTravel,-f.time,.038*f.time);
            let p=repeatBox(rnd*space+rainRun*speed,space);
            let d=distance(f.eye,p);
            let fade=smoothstep(.53,2.15,d)*(1.-smoothstep(11.,17.,d))*smoothstep(0.,.26,p.y-groundH(p.xz));
            let len=(.039+.104*f2)*(1.+.235*f.rain);
            let wide=.00162+.00149*f1+.00067*d;
            position=p+side*(wide*uv.x)-shift*(len*uv.y);
            let bright=(.55+.44*sqrt(f.day)+.62*f.flash);
            c=vec4f(vec3f(.582,.701,.81)*bright,(.065+.155*f2)*fade);
            kind=8u;
        }else{
            let space=vec3f(28.,1.,28.);
            let t=fract(f.time*(2.1+f1)+rnd.y);
            var p=repeatBox(rnd*space,space);
            p.y=groundH(p.xz)+.012+t*.008;
            let d=distance(f.eye,p);
            let r=.012+t*(.051+.023*f1);
            let spread=vec3f(1.,0.,0.)*r;
            position=p+spread*uv.x+vec3f(0.,0.,r)*uv.y;
            c=vec4f(vec3f(.54,.669,.744)*(.48+.47*f.day+f.flash),.312*(1.-t)*(1.-smoothstep(7.,13.,d)));
            kind=9u;age=t;
        }
    }else{
        let o=particles[index];
        c=o.color;age=o.stem.w;kind=u32(o.core.w);seed=o.axis.w;
        let p=o.core.xyz;
        var x=o.axis.xyz;var y=o.stem.xyz;
        if(kind==10u){
            let center=mix(p,y,.5+.54*uv.y);
            let stripe=normalize(cross(f.forward,normalize(y-p)));
            position=center+stripe*uv.x*x.x;
            c=vec4f(o.color.rgb*(1.6+f.flash*4.8),o.color.a);
        }else if(kind==6u){
            // A trapezoid between the blade's current and previous points.
            let h=uv.x*.5+.5;
            let radius=mix(o.axis.xyz,o.stem.xyz,h);
            let tip=mix(o.core.xyz,o.color.xyz,h);
            position=tip-radius*(.5-.5*uv.y);
            c=vec4f(.811,.925,1.04,max(.0031,mix(o.axis.w,o.color.w,h)));
        }else if(kind==3u){
            let along=y;
            let width=normalize(cross(f.forward,normalize(along)))*x.x;
            position=p+along*uv.y+width*uv.x;
        }else if(kind==7u){
            let a=f.time*(2.64+seed)+seed*23.;
            let n=side*cos(a)+up*sin(a);
            let m=side*(-sin(a))+up*cos(a);
            position=p+n*uv.x*x.x+m*uv.y*y.y*(.32+.68*abs(cos(a*1.4)));
        }else{
            position=p+side*uv.x*x.x+up*uv.y*y.y;
        }
    }
    var clip=f.vp*vec4f(position,1.);
    if(c.a<.003){clip=vec4f(3.,3.,0.,1.);}
    return Point(clip,uv,c,seed,kind,age);
}

@fragment fn dust(q:Point)->@location(0) vec4f{
    let a=q.coord;let r=length(a);
    var col=q.tint.rgb;var opacity=q.tint.w;
    let mode=q.style;let age=q.phase;
    let n=q.seed;
    if(mode==0u||mode==1u){
        // Depth is resolved by the main reversed-Z attachment. The silhouette
        // comes from two advecting octaves, with an independently lit rim.
        let drift=vec2f(n*2.5,n*3.41-age*.16);
        let u=textureSampleLevel(noises,linearRepeat,a*.077+drift,1.).rg;
        let w=textureSampleLevel(noises,linearRepeat,a*.167+drift*2.17,1.).ab;
        let shape=saturate(1.-r*r+(.57*u.r+.43*w.r-.57)*1.41);
        opacity*=shape*shape;
        col*=.717+.447*u.y+.2*w.y+.236*a.y;
    }else if(mode==2u){
        let p=vec2f(a.x,a.y*.5+.5);
        let offset=vec2f(n,f.time*-1.24+n);
        let layer=textureSampleLevel(noises,linearRepeat,p*.23+offset*.47,0.).rgb;
        let w=textureSampleLevel(noises,linearRepeat,p*.081+offset*.24,0.).ba;
        let core=abs(p.x+.57*(layer.r-.5)+.28*sin(p.y*8.-f.time*11.+n)*p.y);
        let intensity=saturate((1.-core*(1.4+p.y))*1.16-p.y*.97+(layer.g-.5)*.43+(w.x-.43)*.52);
        col=mix(vec3f(1.49,.122,.009),vec3f(5.41,1.637,.097),smoothstep(.03,.512,intensity));
        col=mix(col,vec3f(9.4,6.47,2.2),smoothstep(.593,.874,intensity));
        opacity*=smoothstep(.051,.34,intensity)*smoothstep(.0,.116,p.y)*(1.-smoothstep(.77,1.,p.y));
    }else if(mode==3u){
        opacity*=square(saturate(1.-abs(a.x)))*smoothstep(-1.,.62,a.y);
    }else if(mode==4u){
        opacity*=exp(-4.*r*r)*(1.-smoothstep(.76,1.,r));
    }else if(mode==6u){
        let edge=exp(-42.*abs(a.y-.906));
        let w=saturate(.5+.5*a.y);
        opacity*=(w*w*.646+edge*.981)*(1.-smoothstep(.929,1.,a.y));
        col*=.68+f.day*.437+edge*.416;
    }else if(mode==7u){
        let width=sin((a.y+.95)*1.59)*(.629+.193*cos(21.*a.y));
        opacity*=1.-smoothstep(width-.1,width,abs(a.x));
        col*=mix(.6,1.,smoothstep(-.06,.11,a.x));
    }else if(mode==8u){
        opacity*=saturate(1.-abs(a.x))*smoothstep(-1.,.02,a.y)*(1.-smoothstep(.72,1.,a.y));
    }else if(mode==11u){
        let crimp=.826+.09*cos(atan2(a.y,a.x)*6.+n*TAU);
        opacity*=1.-smoothstep(.064,crimp,r);
    }else if(mode==10u){
        let line=exp(-41.*abs(a.x));
        opacity*=(line+exp(-4.1*abs(a.x))*.176);
    }else if(mode==9u){
        let side=dot(a,vec2f(cos(n*TAU),sin(n*TAU)));
        opacity*=saturate(1.-abs(r-.719)*5.)*(.684+side*.72);
    }
    opacity=saturate(opacity);
    return vec4f(col*opacity,opacity);
}
